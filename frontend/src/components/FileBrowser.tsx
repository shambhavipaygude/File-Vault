"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useQuery, useMutation } from "@tanstack/react-query"
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, DragEndEvent, closestCenter } from "@dnd-kit/core"

import {
  getClient,
  LIST_DIRECTORY_QUERY,
  DELETE_RESOURCE_MUTATION,
  GET_DOWNLOAD_URL_QUERY,
  MOVE_RESOURCE_MUTATION,
  SEARCH_MY_FILES_QUERY, 
} from "@/services/graphQLService"
import { useAuth } from "@/contexts/authContext"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  FileText,
  Folder,
  Download,
  Share2,
  Trash2,
  ImageIcon,
  FolderOpen,
  FolderPlus,
  Save,
  XCircle,
  Search,
  ArrowLeft, // New Icon
} from "lucide-react"
import { ShareModal } from "./ShareModal"

// TypeScript type for directory items
type DirectoryItem = {
  __typename: "File" | "Folder"
  id?: string
  name: string
  path: string
  metadata?: { size: number; mime: string }
  access?: string
  createdAt?: string
  isVirtual?: boolean
}

// --- Helper Functions ---
const getFileIcon = (item: DirectoryItem) => {
  if (item.__typename === "Folder") return <FolderOpen className="w-4 h-4 text-blue-500" />
  const mimeType = item.metadata?.mime?.toLowerCase()
  if (mimeType?.startsWith("image/")) return <ImageIcon className="w-4 h-4 text-green-500" />
  return <FileText className="w-4 h-4 text-gray-500" />
}

const getFileTypeBadge = (item: DirectoryItem) => {
  if (item.__typename === "Folder") return null;
  const extension = item.name.split(".").pop()?.toLowerCase();
  if (!extension) return null;

  const getColorClasses = (ext: string) => {
    switch (ext) {
      case 'pdf':
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900';
      case 'docx':
      case 'doc':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-900';
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'svg':
        return 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-900';
      case 'xlsx':
      case 'csv':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900';
      case 'zip':
      case 'rar':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-900';
      case 'txt':
        return 'bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-900/20 dark:text-pink-400 dark:border-pink-900';
      default:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-900';
    }
  };

  const colorClasses = getColorClasses(extension);

  return <Badge variant="outline" className={colorClasses}>{extension.toUpperCase()}</Badge>;
};

const formatBytes = (bytes: number) => {
    if (!bytes) return "0 Bytes"; const k = 1024; const sizes = ["Bytes", "KB", "MB", "GB"]; const i = Math.floor(Math.log(bytes) / Math.log(k)); return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}


// --- FileSystemItem Row Component ---
function FileSystemItem({ item, onFolderClick, onShare, onDownload, onDelete }: {
  item: DirectoryItem
  onFolderClick: (path: string) => void
  onShare: (item: DirectoryItem) => void
  onDownload: (item: DirectoryItem) => void
  onDelete: (item: DirectoryItem) => void
}) {
  const { attributes, listeners, setNodeRef: setDraggableNodeRef, isDragging } = useDraggable({
    id: item.path,
    data: item,
  })
  const { setNodeRef: setDroppableNodeRef, isOver } = useDroppable({
    id: item.path,
    data: item,
    disabled: item.__typename !== "Folder",
  })

  const ref = (node: HTMLElement | null) => {
    setDraggableNodeRef(node)
    if (item.__typename === "Folder") setDroppableNodeRef(node)
  }

  // Log createdAt for debugging
  if (item.__typename === "File") {
    console.log("File row:", item.name, "createdAt:", item.createdAt, item);
  }

  return (
    <TableRow
      ref={ref}
      style={{ opacity: isDragging ? 0.5 : 1 }}
      className={`${isOver ? "bg-primary/20" : "hover:bg-muted/30"} ${item.isVirtual ? "bg-blue-50 dark:bg-blue-900/20" : ""} transition-colors`}
      {...(!item.isVirtual ? listeners : {})}
      {...attributes}
    >
      <TableCell
        className={`${item.__typename === "Folder" ? "cursor-pointer" : ""}`}
        onClick={() => !item.isVirtual && item.__typename === "Folder" && onFolderClick(item.path)}
      >
        <div className="flex items-center gap-3">
          {getFileIcon(item)}
          <span className={`font-medium ${item.__typename === "Folder" ? "text-blue-600 dark:text-blue-400" : ""}`}>
            {item.name}
          </span>
          {item.isVirtual && <Badge variant="outline" className="text-blue-600 border-blue-300">New</Badge>}
        </div>
      </TableCell>
      <TableCell>{getFileTypeBadge(item)}</TableCell>
      <TableCell>{item.__typename === "File" && item.metadata ? formatBytes(item.metadata.size) : "—"}</TableCell>
      <TableCell>
  {item.__typename === "File" && item.access && (
    <Badge
      variant="outline"
      className={
        item.access === "public"
          ? "capitalize border-transparent bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900"
          : "capitalize border-transparent bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900"
      }
    >
      {item.access}
    </Badge>
  )}
</TableCell>
      <TableCell>
        {item.__typename === "File" && item.createdAt ? (() => {
          // Try to parse backend date string
          let parsedDate = null;
          // Replace space between date and time with 'T', remove everything after seconds
          const isoString = item.createdAt.replace(' ', 'T').split('.')[0];
          parsedDate = new Date(isoString);
          return !isNaN(parsedDate.getTime()) ? parsedDate.toLocaleDateString() : "—";
        })() : "—"}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          {item.__typename === "File" && (
            <>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-blue-100 hover:text-blue-600" onClick={() => onShare(item)}><Share2 className="w-4 h-4" /></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-green-100 hover:text-green-600" onClick={() => onDownload(item)}><Download className="w-4 h-4" /></Button>
            </>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-100 hover:text-red-600" onClick={() => onDelete(item)}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}

// --- Breadcrumb Navigation Component ---
const Breadcrumbs = ({ path, onNavigate }: { path: string, onNavigate: (path: string) => void }) => {
  const parts = path.split('/').filter(Boolean);
  const crumbs = [{ name: 'My Files', path: '/' }];
  parts.forEach((part, index) => {
    const crumbPath = '/' + parts.slice(0, index + 1).join('/');
    crumbs.push({ name: part, path: crumbPath });
  });

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
      {crumbs.map((crumb, index) => (
        <React.Fragment key={crumb.path}>
          {index > 0 && <span>/</span>}
          <span
            className={index === crumbs.length - 1 ? "font-semibold text-foreground" : "cursor-pointer hover:underline"}
            onClick={() => onNavigate(crumb.path)}
          >
            {crumb.name}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
};


// --- Main File Browser Component ---
export function FileBrowser({
  currentPath,
  setCurrentPath,
  onActionSuccess,
}: { currentPath: string; setCurrentPath: (path: string) => void; onActionSuccess: () => void }) {
  const { token } = useAuth()
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<DirectoryItem | null>(null)
  
  const [isCreatingFolder, setIsCreatingFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")
  const [virtualFolders, setVirtualFolders] = useState<DirectoryItem[]>([])
  
  const [searchQuery, setSearchQuery] = useState("")
  const [filters, setFilters] = useState({ type: 'all', date: 'all' })
  const isSearching = searchQuery.trim() !== ''

  // --- Data Fetching Hooks ---
  const { data: directoryDataRaw, isLoading: isDirectoryLoading, error: directoryError } = useQuery({
    queryKey: ["listDirectory", currentPath],
    queryFn: async () => {
      try {
        const res = await getClient(token).request(LIST_DIRECTORY_QUERY, { path: currentPath }) as { listDirectory: { contents: DirectoryItem[] } };
        return res.listDirectory;
      } catch (err) {
        throw new Error("Could not load files. Please try again.");
      }
    },
    enabled: !!token && !isSearching,
  })

  const { data: searchDataRaw, isLoading: isSearchLoading, error: searchError } = useQuery({
    queryKey: ["searchMyFiles", searchQuery],
    queryFn: async () => {
      try {
        const res = await getClient(token).request(SEARCH_MY_FILES_QUERY, { query: searchQuery });
        return res as { searchMyFiles: DirectoryItem[] };
      } catch (err) {
        throw new Error("Search failed. Please try again.");
      }
    },
    enabled: !!token && isSearching,
  })

  // --- Mutations for Actions ---
  const deleteMutation = useMutation({
    mutationFn: async (path: string) => {
      try {
        return await getClient(token).request(DELETE_RESOURCE_MUTATION, { path });
      } catch (err) {
        throw new Error("Delete failed. Please try again.");
      }
    },
    onSuccess: onActionSuccess,
    onError: () => {
      alert("Delete failed. Please try again.");
    }
  })

  const downloadMutation = useMutation({
    mutationFn: async (filePath: string) => {
      try {
        return await getClient(token).request(GET_DOWNLOAD_URL_QUERY, { filePath });
      } catch (err) {
        throw new Error("Download failed. Please try again.");
      }
    },
    onSuccess: (data: any) => window.open(data.getDownloadURL, "_blank"),
    onError: () => {
      alert("Download failed. Please try again.");
    }
  })

  const moveMutation = useMutation({
    mutationFn: async (variables: { sourcePath: string; destinationPath: string }) => {
      try {
        return await getClient(token).request(MOVE_RESOURCE_MUTATION, variables);
      } catch (err) {
        throw new Error("Move failed. Please try again.");
      }
    },
    onSuccess: () => {
      setVirtualFolders([])
      onActionSuccess()
    },
    onError: () => alert("Move failed. Please try again."),
  })

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  // --- Event Handlers ---
  const handleDelete = async (item: DirectoryItem) => {
    if (item.__typename === 'Folder') {
      try {
        const res = await getClient(token).request(LIST_DIRECTORY_QUERY, { path: item.path });
        const listDirectory = (res as { listDirectory: { contents: DirectoryItem[] } }).listDirectory;
        if (listDirectory.contents.length > 0) {
          alert("Folder is not empty. Please delete its contents first.");
          return;
        }
      } catch (e) {
        alert("Could not verify folder contents. Please try again.");
        return;
      }
    }
    if (window.confirm(`Are you sure you want to delete \"${item.name}\"?`)) {
      deleteMutation.mutate(item.path);
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const sourceItem = active.data.current as DirectoryItem
    const destinationItem = over.data.current as DirectoryItem
    
    if (destinationItem.__typename !== "Folder") return

    const destinationPath = [destinationItem.path, sourceItem.name].join('/').replace(/\/+/g, '/');
    if (destinationPath === sourceItem.path) return

    moveMutation.mutate({ sourcePath: sourceItem.path, destinationPath })
  }

  const handleCreateFolder = () => {
    const allNames = [...(directoryData?.contents || []), ...virtualFolders].map(i => i.name);
    if (!newFolderName || allNames.includes(newFolderName)) {
      alert("A folder with this name already exists or the name is invalid.");
      return;
    }
    const newPath = [currentPath, newFolderName].join('/').replace(/\/+/g, '/');
    setVirtualFolders(prev => [...prev, { __typename: "Folder", name: newFolderName, path: newPath, isVirtual: true }]);
    setNewFolderName("");
    setIsCreatingFolder(false);
  }

  // --- Derived State for Rendering ---
  const directoryData = directoryDataRaw as { contents: DirectoryItem[] } | undefined;
  const searchData = searchDataRaw as { searchMyFiles: DirectoryItem[] } | undefined;

  const displayedItems = useMemo(() => {
    const source = isSearching ? (searchData?.searchMyFiles || []) : [...(directoryData?.contents || []), ...virtualFolders]

    return source.filter(item => {
      // Apply type filter
      if (filters.type !== 'all') {
        if (item.__typename === 'Folder') return false;
        const mime = item.metadata?.mime?.toLowerCase() || '';
        if (filters.type === 'image' && !mime.startsWith('image/')) return false;
        if (filters.type === 'pdf' && mime !== 'application/pdf') return false;
        if (filters.type === 'text' && !mime.startsWith('text/')) return false;
      }
      // Apply date filter
      if (filters.date !== 'all' && item.createdAt) {
        const itemDate = new Date(item.createdAt);
        const now = new Date();
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(now.getDate() - 7);
        if (filters.date === 'today' && itemDate.toDateString() !== now.toDateString()) return false;
        if (filters.date === 'week' && itemDate < sevenDaysAgo) return false;
      }
      return true;
    });
  }, [isSearching, searchData, directoryData, virtualFolders, filters]);

  const isLoading = isDirectoryLoading || isSearchLoading;

  useEffect(() => {
    if (directoryError) {
      alert("Could not load files. Please try again.");
    }
    if (searchError) {
      alert("Search failed. Please try again.");
    }
  }, [directoryError, searchError]);
  
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <ShareModal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} file={selectedFile} refetch={onActionSuccess} />
      
      {/* === GLOBAL HEADER === */}
      <div className="p-4 border-b bg-card space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
                {isSearching ? (
                  <Button variant="ghost" size="sm" onClick={() => setSearchQuery("")} className="gap-2 text-muted-foreground">
                    <ArrowLeft className="w-4 h-4"/>
                    <span>Back to files</span>
                  </Button>
                ) : (
                  <Breadcrumbs path={currentPath} onNavigate={setCurrentPath} />
                )}
            </div>
            <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setIsCreatingFolder(true)} className="gap-2 bg-transparent">
                  <FolderPlus className="w-4 h-4" /> Create Folder
                </Button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search all your files..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={filters.type} onValueChange={(v) => setFilters(f => ({ ...f, type: v }))}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="File type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="image">Images</SelectItem>
                <SelectItem value="pdf">PDFs</SelectItem>
                <SelectItem value="text">Text Files</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.date} onValueChange={(v) => setFilters(f => ({ ...f, date: v }))}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Date modified" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">Past 7 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
      </div>
      
      {/* === FILE DISPLAY AREA === */}
      <Card className="border-0 shadow-none rounded-none">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">Loading...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="w-[120px]">Type</TableHead>
                    <TableHead className="w-[120px] ">Size</TableHead>
                    <TableHead className="w-[120px] ">Access</TableHead>
                    <TableHead className="w-[150px]">Created</TableHead>
                    <TableHead className="w-[100px] text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isCreatingFolder && !isSearching && (
                  <TableRow>
                    <TableCell className="py-2" colSpan={6}>
                      <div className="flex items-center gap-3">
                        <FolderOpen className="w-4 h-4 text-blue-500" />
                        <Input autoFocus value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)}
                          placeholder="New folder name..." className="h-8"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleCreateFolder();
                            if (e.key === 'Escape') setIsCreatingFolder(false);
                          }}
                        />
                        <Button size="icon" className="h-8 w-8" onClick={handleCreateFolder}><Save className="w-4 h-4" /></Button>
                        <Button size="icon" className="h-8 w-8" variant="ghost" onClick={() => setIsCreatingFolder(false)}><XCircle className="w-4 h-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
                {displayedItems.map((item) => (
                  <FileSystemItem key={item.path} item={item}
                    onFolderClick={(path) => setCurrentPath(path)}
                    onShare={(file) => { setSelectedFile(file); setIsShareModalOpen(true); }}
                    onDownload={(file) => downloadMutation.mutate(file.path)}
                    onDelete={handleDelete}
                  />
                ))}
                {displayedItems.length === 0 && !isCreatingFolder && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                      {isSearching ? "No results found for your query." : "This folder is empty."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </DndContext>
  )
}