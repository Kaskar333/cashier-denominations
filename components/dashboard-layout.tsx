'use client';

import { type ReactNode } from 'react';
import { Sidebar } from './sidebar';
import { useApp } from '@/lib/app-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, LogIn } from 'lucide-react';

function LoginPrompt() {
  const { state, setCurrentUser } = useApp();
  const { users } = state;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <LogIn className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>QA Cashier Testing</CardTitle>
          <p className="text-sm text-muted-foreground">
            Select a user to continue testing
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {users.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">
              No users available. Please wait...
            </p>
          ) : (
            users.map((user) => (
              <Button
                key={user.id}
                variant="outline"
                className="w-full justify-start gap-3"
                onClick={() => setCurrentUser(user)}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-sm font-medium">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col items-start">
                  <span className="font-medium">{user.name}</span>
                  <span className="text-xs text-muted-foreground capitalize">
                    {user.role}
                  </span>
                </div>
              </Button>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { state } = useApp();
  const { currentUser } = state;

  if (!currentUser) {
    return <LoginPrompt />;
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="container mx-auto p-6">{children}</div>
      </main>
    </div>
  );
}
