"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { getClient, CREATE_SHARE_LINK_MUTATION, GET_USERS_BY_EMAILS_QUERY } from "@/services/graphQLService";
import { useAuth } from "@/contexts/authContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

type FileItem = {
  __typename: "File" | "Folder";
  id?: string;
  name: string;
  path: string;
};

export function ShareModal({ isOpen, onClose, file, refetch }: { isOpen: boolean; onClose: () => void; file: FileItem | null; refetch: () => void; }) {
  const { token } = useAuth();
  const [isPublic, setIsPublic] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState("");

  const createShareMutation = useMutation({
    mutationFn: (variables: { filePath: string; access: string; allowedUserEmails: string[] }) => {
      const client = getClient(token);
      return client.request(CREATE_SHARE_LINK_MUTATION, variables);
    },
    onSuccess: (data: any) => {
      navigator.clipboard.writeText(data.createShareLink);
      alert("Share link copied to clipboard!");
      refetch();
      onClose();
    },
    onError: (error: any) => {
      alert(`Error creating share link: ${error.message}`);
    },
  });

  if (!file) return null;

  const handleAddEmail = () => {
    if (emailInput && !emails.includes(emailInput)) {
      setEmails([...emails, emailInput]);
      setEmailInput("");
    }
  };

  const handleRemoveEmail = (emailToRemove: string) => {
    setEmails(emails.filter((email) => email !== emailToRemove));
  };
  
  const handleCreateShare = () => {
    const access = isPublic ? "public" : "restricted";
    if (access === "restricted" && emails.length === 0) {
      alert("Please add at least one email for restricted sharing.");
      return;
    }
    createShareMutation.mutate({
      filePath: file.path,
      access: access,
      allowedUserEmails: emails,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share "{file.name}"</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="public-access">Public Access</Label>
            <Switch id="public-access" checked={isPublic} onCheckedChange={setIsPublic} />
          </div>
          {!isPublic && (
            <div>
              <Label>Share with specific people (by email)</Label>
              <div className="flex items-center gap-2 mt-2">
                <Input
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="user@example.com"
                />
                <Button onClick={handleAddEmail}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {emails.map((email) => (
                  <Badge key={email}>
                    {email}
                    <button onClick={() => handleRemoveEmail(email)} className="ml-2">
                      <X size={14} />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button onClick={handleCreateShare} disabled={createShareMutation.isPending}>
            {createShareMutation.isPending ? "Creating Link..." : "Create Share Link"}
          </Button>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
