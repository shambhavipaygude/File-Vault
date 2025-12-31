"use client";

import { useQuery } from "@tanstack/react-query";
import { getClient, LIST_DIRECTORY_QUERY, GET_STATS_QUERY } from "@/services/graphQLService";
import { useAuth } from "@/contexts/authContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { File, HardDrive, TrendingUp } from "lucide-react";

type FileMetadata = {
  size?: number;
  mime?: string;
};

type DirectoryNode = {
  name: string;
  path: string;
  type: "FILE" | "FOLDER";   
  children?: DirectoryNode[]; 
  metadata?: FileMetadata;   
  access?: string | null;    
  shareLink?: string | null; 
};

export function StatsCard({ refreshKey }: { refreshKey: number }) {
  const { token } = useAuth();

  const { data: dirData, isLoading: dirLoading } = useQuery({
    queryKey: ["listDirectory", refreshKey],
    queryFn: async () => {
      const client = getClient(token);
      const res: { listDirectory: { root: DirectoryNode ; vaultFileCount: number } } = await client.request(
        LIST_DIRECTORY_QUERY,
        { path: '/' }
      );
      return res.listDirectory;
    },
    enabled: !!token,
  });

  const { data: statsData, isLoading: statsLoading } = useQuery({
  queryKey: ["fileStats"],
  queryFn: async () => {
    const client = getClient(token);
    const res: { getFileStats: { dedupSize: number; originalSize: number; publicFiles: any[] } } =
      await client.request(GET_STATS_QUERY);
    return res.getFileStats;
  },
  enabled: !!token,
});


  const formatBytes = (bytes: number, decimals = 2) => {
    if (!+bytes) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  };

  const isLoading = dirLoading || statsLoading;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="h-[140px] animate-pulse bg-muted/50"></Card>
        <Card className="h-[140px] animate-pulse bg-muted/50"></Card>
        <Card className="h-[140px] animate-pulse bg-muted/50"></Card>
      </div>
    );
  }

  if (!dirData || !statsData) return <div className="text-center py-8">No statistics available.</div>;

  const storageSavings = statsData.originalSize - statsData.dedupSize;
  const savingsPercent = statsData.originalSize > 0 ? (storageSavings / statsData.originalSize) * 100 : 0;
  const chartData = [
    { name: "Used", value: statsData.dedupSize },
    { name: "Saved", value: storageSavings },
  ];
  const COLORS = ["hsl(var(--primary))", "hsl(var(--primary) / 0.3)"];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

      <Card className="flex flex-col h-[200px]">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Files in Vault</CardTitle>
          <File className="w-4 h-4 text-muted-foreground" />
        </CardHeader>
        <CardContent className="flex-grow flex flex-col justify-center items-start">
          <div className="text-4xl font-bold">{dirData.vaultFileCount}</div>
          <p className="text-xs text-muted-foreground mt-1">Total files managed</p>
        </CardContent>
      </Card>

      <Card className="flex flex-col h-[200px]">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Storage Efficiency</CardTitle>
          <HardDrive className="w-4 h-4 text-muted-foreground" />
        </CardHeader>
        {/* The main fix is here: using a flex container to properly align the chart and text */}
        <CardContent className="flex-grow flex items-center justify-between gap-4">
          <div className="w-[90px] h-[90px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
  <Tooltip
    formatter={(value: number, name: string) => [`${formatBytes(value)}`, name]}
    contentStyle={{
      background: "hsl(var(--background))",
      border: "1px solid hsl(var(--border))",
      borderRadius: "0.5rem",
      padding: "0.5rem",
      fontSize: "0.75rem",
    }}
  />
  <Pie
    data={chartData}
    dataKey="value"
    innerRadius={30}
    outerRadius={40}
    paddingAngle={4}
    stroke="none"
  >
    {chartData.map((entry, index) => (
      <Cell
        key={`cell-${index}`}
        fill={index === 0 ? "#3b82f6" : "#22c55e"} // blue + green
        stroke="#fff"
        strokeWidth={1}
      />
    ))}
  </Pie>
</PieChart>

            </ResponsiveContainer>
          </div>
          <div className="text-right flex-1">
            <p className="text-xl font-bold">{formatBytes(statsData.dedupSize)}</p>
            <p className="text-sm text-muted-foreground">Used Storage</p>
            <p className="text-sm text-green-600 mt-1 font-medium">
              {formatBytes(storageSavings)} saved ({savingsPercent.toFixed(1)}%)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Card 3: Top Public File */}
      <Card className="flex flex-col h-[200px]">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Top Public File</CardTitle>
          <TrendingUp className="w-4 h-4 text-muted-foreground" />
        </CardHeader>
        <CardContent className="flex-grow flex flex-col justify-center items-start">
          {statsData.publicFiles.length === 0 ? (
            <p className="text-sm text-muted-foreground">No public files yet.</p>
          ) : (() => {
            const topFile = [...statsData.publicFiles].sort((a, b) => b.downloadCount - a.downloadCount)[0];
            return (
              <>
                <div className="text-4xl font-bold">{topFile.downloadCount}</div>
                <p className="text-xs text-muted-foreground mt-1 truncate max-w-full">
                  downloads for <span className="font-medium text-primary">{topFile.name}</span>
                </p>
              </>
            );
          })()}
        </CardContent>
      </Card>
    </div>
  );
}

