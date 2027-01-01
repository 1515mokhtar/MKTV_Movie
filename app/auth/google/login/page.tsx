'use client'

import Link from 'next/link'

export default function GoogleLoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-2xl font-semibold">Google sign-in</h1>
        <p className="text-muted-foreground">
          Google authentication now uses Firebase Authentication. Use the Google button on the login page.
        </p>
        <Link href="/login" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-primary-foreground">
          Go to login
        </Link>
      </div>
    </div>
  )
}
