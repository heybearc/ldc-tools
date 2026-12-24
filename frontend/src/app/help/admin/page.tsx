'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminHelpPage() {
  const router = useRouter();

  const adminTopics = [
    {
      title: 'Accounts',
      description: 'Add, edit, and manage sign-in accounts and permissions',
      icon: '👥',
      topics: [
        { title: 'Inviting New Users', href: '/help/admin/invitations' },
        { title: 'Understanding User Roles', href: '/help/admin/user-roles' },
        { title: 'Managing User Roles', href: '/help/admin/roles' },
        { title: 'Deactivating Users', href: '/help/admin/users' }
      ]
    },
    {
      title: 'Email Configuration',
      description: 'See the shared mailbox used for invitations and notifications',
      icon: '📧',
      topics: [
        { title: 'Cloudigan Mail', href: '/help/admin/email-config' },
        { title: 'Testing Email', href: '/help/admin/email-config' },
        { title: 'Shared mailbox', href: '/help/admin/email-config' }
      ]
    },
    {
      title: 'System Administration',
      description: 'System settings, health monitoring, and maintenance',
      icon: '⚙️',
      topics: [
        { title: 'System Operations Guide', href: '/help/admin/system-operations' },
        { title: 'System Health Dashboard', href: '/admin/system' },
        { title: 'Audit Logs', href: '/help/admin/audit-logs' },
        { title: 'Cache Management', href: '/admin/cache' }
      ]
    }
  ];

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <button
          onClick={() => router.push('/help')}
          className="text-blue-600 hover:text-blue-800 mb-4 flex items-center"
        >
          ← Back to Help Center
        </button>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">⚙️ Admin Panel Help</h1>
        <p className="text-gray-600">
          Comprehensive guides for system administrators and Construction Group overseers
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-2">User accounts</h2>
        <p className="text-gray-700">
          Open Admin, then Accounts. A new account appears in the list right away, including someone who has not finished setting up sign-in.
          Select one or more people with the checkboxes. Send invitations emails each of them a setup link. You can also change access, status, or construction group for the selected people, then choose Apply.
          Open More actions on one row to send a single invitation, or choose the pencil to change a name or email and then Update User.
          On that edit form, Can submit requests lets the account send a work request. Construction group oversight already can. This does not make them Personnel.
          For someone who has not accepted an invitation, open More actions and choose Cancel Invitation.
          A notice asks you to confirm. They stay on the accounts list as inactive and cannot accept that invite.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {adminTopics.map((section) => (
          <div key={section.title} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start mb-4">
              <span className="text-4xl mr-3">{section.icon}</span>
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-1">{section.title}</h2>
                <p className="text-sm text-gray-600">{section.description}</p>
              </div>
            </div>
            <ul className="space-y-2">
              {section.topics.map((topic) => (
                <li key={topic.title}>
                  <Link
                    href={topic.href}
                    className="text-blue-600 hover:text-blue-800 hover:underline flex items-center"
                  >
                    <span className="mr-2">→</span>
                    {topic.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-2">📚 What's New in v1.8.2</h3>
        <ul className="space-y-2 text-gray-700">
          <li className="flex items-start">
            <span className="mr-2">✨</span>
            <span><strong>User Invitations:</strong> Send email invitations to new users with personalized welcome messages</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">🔧</span>
            <span><strong>Email Configuration:</strong> Improved email setup with better error handling and testing</span>
          </li>
        </ul>
        <Link
          href="/help/release-notes"
          className="mt-4 inline-block text-blue-600 hover:text-blue-800 font-medium"
        >
          View Full Release Notes →
        </Link>
      </div>
    </div>
  );
}
