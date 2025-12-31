"use client";

import { useState } from "react";
import { Header } from "@/components/Header";
import { StatsCard } from "@/components/StatsCards";
import { FileUpload } from "@/components/FileUpload";
import { FileBrowser } from "@/components/FileBrowser";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardPage() {
  const [currentPath, setCurrentPath] = useState("/");
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = () => {
    setRefreshKey(prev => prev + 1); 
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      <Header />
      <main className="container mx-auto px-6 py-8 space-y-8">
        {/* This now correctly triggers a refetch in StatsCard */}
        <StatsCard refreshKey={refreshKey} />

        <Card className="border-2 shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">File Upload</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Upload to: {currentPath}
            </p>
          </CardHeader>
          <CardContent>
            <FileUpload
              currentPath={currentPath}
              onUploadSuccess={triggerRefresh}
            />
          </CardContent>
        </Card>

        <FileBrowser
          // The 'key' prop forces a remount, which is a simple way to refresh
          key={refreshKey} 
          currentPath={currentPath}
          setCurrentPath={setCurrentPath}
          // This new prop allows the component to trigger a refresh on delete
          onActionSuccess={triggerRefresh} 
        />
      </main>
    </div>
  );
}