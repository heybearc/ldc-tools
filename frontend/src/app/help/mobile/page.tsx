import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth-config'
import HelpLayout from '@/components/HelpLayout'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function MobileHelpPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <HelpLayout title="Mobile app">
      <div className="max-w-4xl mx-auto">
        <nav className="mb-6 text-sm">
          <Link href="/help" className="text-blue-600 hover:text-blue-800">Help Center</Link>
          <span className="mx-2 text-gray-400">/</span>
          <span className="text-gray-600">Mobile app</span>
        </nav>

        <h1 className="text-3xl font-bold text-gray-900 mb-6">Mobile app</h1>

        <div className="prose prose-lg max-w-none">
          <p>
            The website has the install links for the phone and tablet app. Sign in on the website first, then open Mobile app.
          </p>
          <h2>Install it</h2>
          <ol>
            <li>Open Help and choose Mobile app, or open it from the dashboard.</li>
            <li>On an iPhone or iPad, choose Download on the App Store. Accept the test in TestFlight, then install LDC Tools.</li>
            <li>On an Android phone, choose Get it on Google Play. Sign in with the Google account that was added to the test, then install LDC Tools.</li>
            <li>Open the app and sign in with the same LDC Tools account. Leave the server at ldctools.com.</li>
          </ol>
          <p>
            Downloading the app does not create an account. An administrator creates that account first.
          </p>
          <p>
            My Work lists only work assigned to you. Personnel and an admin can add work from My Work. The construction group, and anyone an admin grants request access, can send a request. Add process opens Processes. New process opens the form. A saved process can be edited. A new process is saved as a draft until it is published.
          </p>
          <p>
            You stay signed in on the phone. Allow notifications for LDC Tools when the phone asks. Those alerts do not depend on Background App Refresh. On More, Unlock with Face ID opens the saved session. Face ID is included in the next phone update.
          </p>
          <p>
            <Link href="/mobile">Open the install page</Link>
          </p>
        </div>
      </div>
    </HelpLayout>
  )
}
