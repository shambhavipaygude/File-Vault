"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { getClient, RESOLVE_SHARE_LINK_QUERY, ADD_TO_VAULT_MUTATION, GET_DOWNLOAD_URL_QUERY } from "../../services/graphQLService";
import { useAuth } from "../../contexts/authContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Download, PlusCircle, Shield, AlertTriangle, Loader2 } from "lucide-react";
import Link from 'next/link';

// A simple utility to format bytes into a human-readable string
const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

export default function SharePage() {
  const { token: authToken } = useAuth();
  const params = useParams();
  const router = useRouter();
  const linkToken = params.token as string;

  const { data, isLoading, error } = useQuery({
    queryKey: ["resolveShare", linkToken],
    queryFn: async () => {
      const client = getClient(authToken);
      const response: any = await client.request(RESOLVE_SHARE_LINK_QUERY, { linkToken });
      // Assuming the response includes 'name' and 'size'
      return response.resolveSharedLink;
    },
    enabled: !!linkToken,
  });

  const downloadMutation = useMutation({
    mutationFn: async (token: string) => {
      const client = getClient(authToken);
      const response: any = await client.request(GET_DOWNLOAD_URL_QUERY, { linkToken: token });
      return response.getDownloadURL;
    },
    onSuccess: (url) => {
      window.open(url, '_blank');
    },
    onError: (err: any) => {
      alert("Download failed: " + err.message);
    }
  });

  const addToVaultMutation = useMutation({
    mutationFn: (variables: { linkToken: string; destinationPath: string }) => {
        const client = getClient(authToken);
        return client.request(ADD_TO_VAULT_MUTATION, variables);
    },
    onSuccess: () => {
        alert("File successfully added to your vault!");
    },
    onError: (err: any) => {
        alert("Failed to add to vault: " + err.message);
    }
  });

  const errorMessage = (error as any)?.response?.errors[0]?.message || "Could not load file details.";
  const isAuthError = errorMessage.toLowerCase().includes("authentication");

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center text-center p-8 space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading shared file...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center text-center p-8 space-y-4 bg-destructive/5 rounded-lg">
          <AlertTriangle className="w-10 h-10 text-destructive" />
          <p className="font-semibold text-destructive">{isAuthError ? "Access Denied" : "An Error Occurred"}</p>
          <p className="text-sm text-muted-foreground">{errorMessage}</p>
          {isAuthError && (
              <Button onClick={() => router.push('/login')} variant="destructive">
                Go to Login
              </Button>
          )}
        </div>
      );
    }

    if (data) {
      return (
        <div className="text-center space-y-6">
            <div className="flex justify-center">
                <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center">
                    <FileText className="w-10 h-10 text-primary" />
                </div>
            </div>
            <div>
                <p className="font-bold text-2xl text-foreground">{data.name}</p>
                {/* Assuming 'size' is returned from the API */}
                <p className="text-muted-foreground">{formatBytes(data.size || 0)}</p>
            </div>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4">
              <Button 
                onClick={() => addToVaultMutation.mutate({ linkToken, destinationPath: "/" })} 
                disabled={!authToken || addToVaultMutation.isPending}
                variant="outline"
              >
                <PlusCircle className="w-4 h-4 mr-2" />
                {addToVaultMutation.isPending ? "Adding..." : "Add to My Vault"}
              </Button>
              <Button onClick={() => downloadMutation.mutate(linkToken)} disabled={downloadMutation.isPending}>
                <Download className="w-4 h-4 mr-2" />
                {downloadMutation.isPending ? "Preparing..." : "Download"}
              </Button>
            </div>
            {!authToken && 
                <p className="text-sm text-center text-muted-foreground pt-4">
                    <Link href="/login" className="text-primary hover:underline font-semibold">Log in</Link> to add this file to your vault.
                </p>
            }
        </div>
      );
    }

    return <p className="text-sm text-muted-foreground text-center">File not found or unavailable.</p>;
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-gray-200 dark:from-slate-900 dark:to-gray-800">
      <Card className="w-full max-w-lg shadow-2xl backdrop-blur-sm bg-white/80 dark:bg-black/80 border-2">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2 text-2xl">
            <Shield className="text-primary"/> File Share
          </CardTitle>
          <CardDescription>You've received a shared file via FileVault</CardDescription>
        </CardHeader>
        <CardContent>
            {renderContent()}
        </CardContent>
      </Card>
    </div>
  );
}