'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useMutation } from '@tanstack/react-query';
import { getClient, UPLOAD_FILES_MUTATION } from '@/services/graphQLService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Upload, X, Shield, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import { useAuth } from '@/contexts/authContext';
import path from 'path';

const formatBytes = (bytes: number) => {
  if (!bytes) return "0 Bytes"
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}


export function FileUpload({ currentPath, onUploadSuccess }: { currentPath: string; onUploadSuccess: () => void; }) {
  const [files, setFiles] = useState<File[]>([]);
  const { token } = useAuth();

  const uploadMutation = useMutation({
    mutationFn: async (uploadData: { files: File[], destinationPath: string }) => {
      const client = getClient(token);
      const formData = new FormData();
      
      const operations = {
        query: UPLOAD_FILES_MUTATION,
        variables: {
          uploads: uploadData.files.map(file => ({
            file: null,
            path: path.join(uploadData.destinationPath, file.name),
          })),
        },
      };

      const map: { [key: string]: string[] } = {};
      uploadData.files.forEach((_, i) => {
        map[i] = [`variables.uploads.${i}.file`];
      });

      formData.append('operations', JSON.stringify(operations));
      formData.append('map', JSON.stringify(map));
      uploadData.files.forEach((file, i) => {
        formData.append(i.toString(), file);
      });
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND}/query`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upload failed: ${errorText}`);
      }

      const result = await response.json();
      if (result.errors) {
        throw new Error(result.errors[0].message);
      }
      return result.data.uploadFiles;
    },
    onSuccess: () => {
      onUploadSuccess();
      setFiles([]); // Clear files after successful upload
    },
    onError: (error: any) => {
      alert(`Upload error: ${error.message}`);
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setFiles(prev => [...prev, ...acceptedFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  const handleUpload = () => {
    if (files.length > 0) {
      uploadMutation.mutate({ files, destinationPath: currentPath });
    }
  };

  const removeFile = (fileToRemove: File) => {
    setFiles(files.filter(file => file !== fileToRemove));
  };

  return (
    <div className="space-y-4">
      {/* Improved dropzone with more visual feedback */}
      <div {...getRootProps()} className={`relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-300 ease-in-out ${isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'}`}>
        <input {...getInputProps()} />
        <div className={`mx-auto flex flex-col items-center justify-center space-y-2 transition-transform duration-300 ${isDragActive ? 'scale-110' : ''}`}>
           <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
            <Upload className="h-6 w-6 text-muted-foreground" />
           </div>
          <p className="text-muted-foreground"><span className="font-semibold text-primary">Click to upload</span> or drag and drop</p>
          <p className="text-xs text-muted-foreground">Maximum file size: 100MB</p>
        </div>
      </div>
      
      {/* Redesigned file list */}
      {files.length > 0 && (
        <div className="space-y-2">
            <h3 className="text-sm font-medium">Files to Upload ({files.length})</h3>
            <div className="border rounded-md max-h-40 overflow-y-auto">
              {files.map((file, index) => (
                <div key={index} className="flex items-center justify-between p-2 border-b last:border-b-0">
                  <div className="flex items-center gap-3">
                     <FileText size={24} className="text-muted-foreground" />
                     <div>
                        <p className="text-sm font-medium truncate max-w-xs">{file.name}</p>
                        <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                     </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeFile(file)}><X size={16} /></Button>
                </div>
              ))}
            </div>
        </div>
      )}

      {uploadMutation.isPending && <Progress value={50} className="w-full" />}
      
      <div className="flex items-center justify-between">
         {/* Improved feedback messages */}
        <div>
            {uploadMutation.isSuccess && <div className="flex items-center gap-2 text-sm text-green-600"><CheckCircle size={16} /><span>Upload successful!</span></div>}
            {uploadMutation.isError && <div className="flex items-center gap-2 text-sm text-red-600"><AlertCircle size={16} /><span>Upload failed. Please try again.</span></div>}
        </div>
        <Button onClick={handleUpload} disabled={files.length === 0 || uploadMutation.isPending}>
          {uploadMutation.isPending ? 'Uploading...' : `Upload ${files.length} File(s)`}
        </Button>
      </div>
    </div>
  );

}
