// NextAuth v4 Middleware
import { getToken } from 'next-auth/jwt'
import { NextRequest, NextResponse } from 'next/server'

const PUBLIC_ASSET = /\.(?:svg|png|jpe?g|gif|webp|ico|css|js|map|txt|csv|woff2?)$/i

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow access to auth pages, API routes, and public files such as /logo.svg.
  // Signed-out pages request those files with no session cookie.
  if (
    pathname.startsWith('/auth/') ||
    pathname === '/privacy' ||
    pathname === '/support' ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon.ico') ||
    PUBLIC_ASSET.test(pathname)
  ) {
    return NextResponse.next()
  }

  // Check for NextAuth session token
  const sessionToken = request.cookies.get('next-auth.session-token') || 
                       request.cookies.get('__Secure-next-auth.session-token')

  if (sessionToken && pathname !== '/auth/change-password' && !pathname.startsWith('/auth/signout')) {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    if (token?.mustChangePassword) {
      return NextResponse.redirect(new URL('/auth/change-password', request.url))
    }
  }

  // If no session token, redirect to signin
  if (!sessionToken) {
    const signinUrl = new URL('/auth/signin', request.url)
    signinUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(signinUrl)
  }

  const retired = retiredDestination(pathname)
  if (retired) {
    return NextResponse.redirect(new URL(retired, request.url))
  }

  return NextResponse.next()
}

function retiredDestination(pathname: string): string | null {
  if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
    return '/'
  }

  const retiredHelp = [
    '/help/volunteers',
    '/help/volunteer-roles',
    '/help/crew-requests',
    '/help/schedule-notifications',
  ]
  if (retiredHelp.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    return '/help'
  }

  const retiredApp = [
    '/volunteers',
    '/contacts',
    '/congregations',
    '/calendar',
    '/crew-request',
    '/crew-requests',
    '/my-requests',
  ]
  if (retiredApp.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    return '/'
  }

  return null
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets (logo, favicon.svg, service worker, templates)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|csv|woff2?)$).*)',
  ],
};
