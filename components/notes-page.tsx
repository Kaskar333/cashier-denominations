'use client';

import { useState, useRef, useEffect } from 'react';
import { useApp } from '@/lib/app-context';
import type { Note } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Plus,
  Search,
  Trash2,
  FileText,
  Save,
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Calendar,
  Clock,
  ChevronRight,
  MoreVertical,
  Image as ImageIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function NotesPage() {
  const { state, addNote, updateNote, deleteNote } = useApp();
  const { notes } = state;

  const [activeNoteId, setActiveNoteId] = useState<string | null>(notes[0]?.id || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [localTitle, setLocalTitle] = useState('');
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Standardize paragraph separator to ensure Enter key creates a new paragraph
    document.execCommand('defaultParagraphSeparator', false, 'p');
  }, []);

  const activeNote = notes.find((n) => n.id === activeNoteId);

  useEffect(() => {
    if (activeNote) {
      setLocalTitle(activeNote.title);
      if (editorRef.current) {
        editorRef.current.innerHTML = activeNote.content;
      }
    } else {
      setLocalTitle('');
      if (editorRef.current) {
        editorRef.current.innerHTML = '';
      }
    }
  }, [activeNoteId, activeNote]);

  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateNote = () => {
    const title = 'Untitled Note';
    const content = '<p>Start typing here...</p>';
    addNote(title, content);
    // The new note will be at the top of the array
    setTimeout(() => {
        if (state.notes.length > 0) {
            setActiveNoteId(state.notes[0].id);
        }
    }, 50);
  };

  const handleSave = () => {
    if (activeNote) {
      updateNote({
        ...activeNote,
        title: localTitle || 'Untitled Note',
        content: editorRef.current?.innerHTML || '',
      });
      setIsEditing(false);
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        execCommand('insertImage', base64);
        setIsEditing(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="flex h-[calc(100vh-140px)] flex-col gap-6 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Notes</h1>
          <p className="text-sm text-muted-foreground">
            Keep track of testing procedures and observations
          </p>
        </div>
        <Button onClick={handleCreateNote} className="gap-2 shadow-sm">
          <Plus className="h-4 w-4" />
          New Note
        </Button>
      </div>

      <div className="flex flex-1 gap-6 overflow-hidden">
        {/* Sidebar List */}
        <Card className="w-80 flex flex-col overflow-hidden border-border/50 shadow-sm">
          <div className="p-4 space-y-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search notes..."
                className="pl-9 bg-muted/30 border-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <Separator />
          <div className="flex-1 overflow-auto p-2 space-y-1">
            {filteredNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                <FileText className="h-10 w-10 text-muted-foreground/30 mb-2" />
                <p className="text-xs text-muted-foreground">No notes found</p>
              </div>
            ) : (
              filteredNotes.map((note) => (
                <button
                  key={note.id}
                  onClick={() => setActiveNoteId(note.id)}
                  className={cn(
                    'w-full text-left p-3 rounded-lg transition-all duration-200 group',
                    activeNoteId === note.id
                      ? 'bg-primary/10 border-l-4 border-l-primary shadow-sm'
                      : 'hover:bg-muted/50 border-l-4 border-l-transparent'
                  )}
                >
                  <div className="flex justify-between items-start mb-1">
                    <h3 className={cn(
                      "font-semibold text-sm truncate pr-2",
                      activeNoteId === note.id ? "text-primary" : "text-foreground"
                    )}>
                      {note.title || 'Untitled Note'}
                    </h3>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 mb-2 font-light">
                    {note.content.replace(/<[^>]*>/g, '') || 'No content...'}
                  </p>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground/70">
                    <Calendar className="h-3 w-3" />
                    {formatDate(note.updatedAt)}
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        {/* Editor Area */}
        <Card className="flex-1 flex flex-col overflow-hidden border-border/50 shadow-sm">
          {activeNote ? (
            <>
              {/* Toolbar */}
              <div className="flex items-center justify-between p-2 border-b bg-muted/10">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => execCommand('bold')}
                    title="Bold"
                  >
                    <Bold className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => execCommand('italic')}
                    title="Italic"
                  >
                    <Italic className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="h-6 mx-1" />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => execCommand('formatBlock', 'h1')}
                    title="Heading 1"
                  >
                    <Heading1 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => execCommand('formatBlock', 'h2')}
                    title="Heading 2"
                  >
                    <Heading2 className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="h-6 mx-1" />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => execCommand('insertUnorderedList')}
                    title="Bullet List"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => execCommand('insertOrderedList')}
                    title="Numbered List"
                  >
                    <ListOrdered className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="h-6 mx-1" />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => fileInputRef.current?.click()}
                    title="Insert Image"
                  >
                    <ImageIcon className="h-4 w-4" />
                  </Button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => {
                          deleteNote(activeNote.id);
                          setActiveNoteId(null);
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Note
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button
                    size="sm"
                    className={cn(
                      "h-8 gap-2 transition-all duration-300",
                      isEditing 
                        ? "bg-primary shadow-md scale-105" 
                        : "bg-muted text-muted-foreground hover:bg-muted"
                    )}
                    onClick={handleSave}
                    disabled={!isEditing}
                  >
                    <Save className={cn("h-4 w-4", isEditing && "animate-pulse")} />
                    {isEditing ? "Save Changes" : "Saved"}
                  </Button>
                </div>
              </div>

              {/* Title & Editor */}
              <div className="flex-1 flex flex-col p-8 overflow-auto">
                <input
                  type="text"
                  value={localTitle}
                  onChange={(e) => setLocalTitle(e.target.value)}
                  placeholder="Note Title"
                  className="text-3xl font-bold bg-transparent border-none outline-none mb-6 placeholder:text-muted-foreground/30"
                />
                <div className="flex items-center gap-4 text-xs text-muted-foreground mb-8">
                    <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        Created {formatDate(activeNote.createdAt)}
                    </div>
                    <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        Last updated {formatDate(activeNote.updatedAt)}
                    </div>
                </div>
                <div
                  ref={editorRef}
                  contentEditable
                  className="flex-1 outline-none prose prose-sm max-w-none dark:prose-invert min-h-[400px]"
                  onInput={() => setIsEditing(true)}
                  onFocus={() => {
                    document.execCommand('defaultParagraphSeparator', false, 'p');
                  }}
                  data-placeholder="Start typing..."
                />
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-muted-foreground bg-muted/5">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 opacity-20" />
              </div>
              <h3 className="text-lg font-medium text-foreground mb-1">Select a note to view</h3>
              <p className="text-sm max-w-[250px]">Choose a note from the left sidebar or create a new one to start writing.</p>
              <Button variant="outline" className="mt-6" onClick={handleCreateNote}>
                <Plus className="mr-2 h-4 w-4" />
                Create New Note
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
