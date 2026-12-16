import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth-config'
import HelpLayout from '@/components/HelpLayout'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function ChatHelpPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <HelpLayout title="Chat">
      <div className="max-w-4xl mx-auto">
        <nav className="mb-6 text-sm">
          <Link href="/help" className="text-blue-600 hover:text-blue-800">Help Center</Link>
          <span className="mx-2 text-gray-400">/</span>
          <span className="text-gray-600">Chat</span>
        </nav>

        <h1 className="text-3xl font-bold text-gray-900 mb-6">Chat</h1>

        <div className="prose prose-lg max-w-none">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-blue-900 mt-0 mb-3">Who can you message?</h2>
            <p className="text-blue-800 mb-0">
              The Personnel team in this construction group. Directory names are not in chat. Another group does not see these chats.
            </p>
          </div>

          <h2>Team chat</h2>
          <p>
            Open Chat. Your conversations stay in the list on the left, and the messages open on the right. Choosing a conversation marks it read. The message box stays at the bottom. A sent message shows the day and time, then Delivered, and Seen after the other person opens it. Choose GIF to search for a picture instead of picking a file from this computer. A web address in a message is a link. Pasting a linked title keeps the address with the title. A message there goes to the Personnel team in this construction group. On a phone, the conversation list fills the screen. Choose a conversation to open it. It is not marked read until you choose it. Choose Chats to return to the list, and New chat to message someone on the Personnel team. The phone app has the same team room and direct messages. Type a message and choose Send. Choose Mark unread to keep a conversation marked until you are ready, or Mark read to clear it. The Chat link shows how many conversations are still unread. The phone app can also show an alert, a badge, and a sound for a new chat message, an announcement, or work that is available to claim. Allow alerts when the phone asks.
          </p>

          <h2>Archive and delete</h2>
          <p>
            Choose Archive to take a conversation off your list. It stays available under Archive, and Restore puts it back. A new chat with that person also brings it back. Admins can open Archive to see who filed a conversation away, restore it for them, or delete the chat for everyone. Delete removes the messages. Team chat comes back as an empty room.
          </p>

          <h2>Status</h2>
          <p>
            Each person has a status on their direct message. Automatic and Available show Available while they are signed in on the site or the phone app, and Working while a task they started is still open. Away starts after they leave, then Offline. They can also choose Available, Away, Busy, Do not disturb, Be right back, or Appear offline, and add a short note. Do not disturb holds the chat alert. The status clears back to Offline when they are signed out.
          </p>

          <h2>A direct message</h2>
          <p>
            Choose New chat. Search by name or email, or choose a person from the list. That conversation stays between the two of you. The Personnel team stays out of the conversation list until you start a chat. Turn on notifications in the browser when you want this computer to be told about a new message. Each phone and computer does this once.
          </p>
        </div>
      </div>
    </HelpLayout>
  )
}
