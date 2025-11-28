"use client";

import { useSignInWithGoogle } from "react-firebase-hooks/auth";
import { getAuth } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Chrome } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useUser } from "@/firebase";

export default function LoginPage() {
  const auth = getAuth();
  const [signInWithGoogle, , loading, error] = useSignInWithGoogle(auth);
  const { user, loading: userLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.push('/');
    }
  }, [user, router]);

  return (
    <div className="flex items-center justify-center min-h-[80vh]">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle>Welcome Back!</CardTitle>
          <CardDescription>Sign in to continue to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col space-y-4">
            <Button onClick={() => signInWithGoogle()} disabled={loading}>
              <Chrome className="mr-2 h-4 w-4" /> 
              Sign in with Google
            </Button>
            {error && <p className="text-red-500 text-sm text-center">{error.message}</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
