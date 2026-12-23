#!/usr/bin/env ruby
# Print App Store and Play review status. Never prints keys, tokens, or demo passwords.

require "json"
require "openssl"
require "base64"
require "net/http"
require "uri"

ROOT = File.expand_path("..", __dir__)
ENV_PATH = File.join(ROOT, "fastlane", ".env")
APP_ID = "6830767824"
BUNDLE_ID = "com.ldctools.mobile"

def load_env(path)
  abort("Missing #{path}. Copy fastlane/.env.example to fastlane/.env.") unless File.exist?(path)
  env = {}
  File.readlines(path).each do |line|
    line = line.strip
    next if line.empty? || line.start_with?("#") || !line.include?("=")
    key, value = line.split("=", 2)
    env[key] = value
  end
  env
end

def b64url(data)
  Base64.urlsafe_encode64(data).delete("=")
end

def require_keys!(env, *names)
  missing = names.select { |name| env[name].to_s.strip.empty? }
  abort("Missing #{missing.join(", ")} in fastlane/.env") unless missing.empty?
end

def asc_token(env)
  require_keys!(env, "ASC_KEY_ID", "ASC_ISSUER_ID", "ASC_KEY_PATH")
  key_path = File.expand_path(env.fetch("ASC_KEY_PATH"))
  abort("ASC_KEY_PATH does not exist") unless File.exist?(key_path)
  key = OpenSSL::PKey.read(File.read(key_path))
  header = b64url({ alg: "ES256", kid: env.fetch("ASC_KEY_ID"), typ: "JWT" }.to_json)
  now = Time.now.to_i
  payload = b64url({
    iss: env.fetch("ASC_ISSUER_ID"),
    iat: now,
    exp: now + 1100,
    aud: "appstoreconnect-v1"
  }.to_json)
  signing_input = "#{header}.#{payload}"
  asn1 = key.sign(OpenSSL::Digest::SHA256.new, signing_input)
  seq = OpenSSL::ASN1.decode(asn1)
  r = seq.value[0].value.to_s(2).rjust(32, "\x00")
  s = seq.value[1].value.to_s(2).rjust(32, "\x00")
  "#{signing_input}.#{b64url(r + s)}"
end

def http_json(method, url, headers = {}, body = nil)
  uri = URI(url)
  klass = { get: Net::HTTP::Get, post: Net::HTTP::Post, delete: Net::HTTP::Delete }.fetch(method)
  req = klass.new(uri)
  headers.each { |key, value| req[key] = value }
  if body
    req["Content-Type"] ||= "application/json"
    req.body = body
  end
  res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: true) { |http| http.request(req) }
  parsed = JSON.parse(res.body) rescue { "raw" => res.body.to_s }
  [res.code.to_i, parsed]
end

def asc_get(path, token)
  http_json(:get, "https://api.appstoreconnect.apple.com#{path}", {
    "Authorization" => "Bearer #{token}",
    "Accept" => "application/json"
  })
end

def play_token(env)
  require_keys!(env, "PLAY_JSON_KEY_PATH")
  key_path = File.expand_path(env.fetch("PLAY_JSON_KEY_PATH"))
  abort("PLAY_JSON_KEY_PATH does not exist") unless File.exist?(key_path)
  sa = JSON.parse(File.read(key_path))
  now = Time.now.to_i
  header = b64url({ alg: "RS256", typ: "JWT" }.to_json)
  claim = b64url({
    iss: sa.fetch("client_email"),
    scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  }.to_json)
  signing_input = "#{header}.#{claim}"
  key = OpenSSL::PKey::RSA.new(sa.fetch("private_key"))
  jwt = "#{signing_input}.#{b64url(key.sign(OpenSSL::Digest::SHA256.new, signing_input))}"
  uri = URI("https://oauth2.googleapis.com/token")
  req = Net::HTTP::Post.new(uri)
  req.set_form_data("grant_type" => "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion" => jwt)
  res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: true) { |http| http.request(req) }
  body = JSON.parse(res.body) rescue {}
  abort("Play token request failed (HTTP #{res.code})") unless body["access_token"]
  body["access_token"]
end

def play_json(method, path, token, body = nil)
  http_json(method, "https://androidpublisher.googleapis.com#{path}", {
    "Authorization" => "Bearer #{token}"
  }, body)
end

env = load_env(ENV_PATH)
token = asc_token(env)

puts "=== iOS App Store ==="
code, versions = asc_get("/v1/apps/#{APP_ID}/appStoreVersions?limit=10", token)
abort("App Store versions failed (HTTP #{code})") unless code == 200
(versions["data"] || []).each do |version|
  attrs = version["attributes"] || {}
  vid = version["id"]
  _, build = asc_get("/v1/appStoreVersions/#{vid}/build?fields[builds]=version,processingState,uploadedDate,expired", token)
  build_attrs = build.dig("data", "attributes") || {}
  puts [
    "version=#{attrs["versionString"]}",
    "state=#{attrs["appStoreState"]}",
    "releaseType=#{attrs["releaseType"]}",
    "build=#{build_attrs["version"] || "none"}",
    "processing=#{build_attrs["processingState"] || "n/a"}"
  ].join(" ")
end
puts "versions=none" if (versions["data"] || []).empty?

puts "\n=== iOS review submissions ==="
code, subs = asc_get("/v1/reviewSubmissions?filter[app]=#{APP_ID}&limit=5", token)
abort("Review submissions failed (HTTP #{code})") unless code == 200
(subs["data"] || []).each do |submission|
  attrs = submission["attributes"] || {}
  puts "state=#{attrs["state"]} submitted=#{attrs["submittedDate"] || "n/a"} platform=#{attrs["platform"]}"
end
puts "submissions=none" if (subs["data"] || []).empty?

puts "\n=== iOS builds ==="
code, builds = asc_get("/v1/builds?filter[app]=#{APP_ID}&sort=-uploadedDate&limit=5&fields[builds]=version,processingState,uploadedDate,expired", token)
abort("Builds failed (HTTP #{code})") unless code == 200
(builds["data"] || []).each do |build|
  attrs = build["attributes"] || {}
  puts "build=#{attrs["version"]} processing=#{attrs["processingState"]} uploaded=#{attrs["uploadedDate"]} expired=#{attrs["expired"]}"
end

puts "\n=== Google Play ==="
play = play_token(env)
code, edit = play_json(:post, "/androidpublisher/v3/applications/#{BUNDLE_ID}/edits", play, "{}")
abort("Play edit failed (HTTP #{code})") unless edit["id"]
edit_id = edit["id"]
begin
  code, tracks = play_json(:get, "/androidpublisher/v3/applications/#{BUNDLE_ID}/edits/#{edit_id}/tracks", play)
  abort("Play tracks failed (HTTP #{code})") unless code == 200
  (tracks["tracks"] || []).each do |track|
    releases = track["releases"] || []
    if releases.empty?
      puts "track=#{track["track"]} releases=none"
    else
      releases.each do |release|
        puts [
          "track=#{track["track"]}",
          "status=#{release["status"]}",
          "name=#{release["name"]}",
          "codes=#{Array(release["versionCodes"]).join(",")}"
        ].join(" ")
      end
    end
  end
ensure
  play_json(:delete, "/androidpublisher/v3/applications/#{BUNDLE_ID}/edits/#{edit_id}", play)
end
