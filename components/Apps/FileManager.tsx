import React, { useState, useEffect, useRef } from 'react';
import { Folder, FileText, Image as ImageIcon, Music, MoreHorizontal, Search, ChevronLeft, LayoutGrid, List as ListIcon, Plus, File, CheckCircle2, Circle, Copy, Move, Trash2, ClipboardPaste, X as XIcon, Edit2, MousePointerClick, FolderPlus } from 'lucide-react';

interface FileSystemItem {
  id: string;
  parentId: string | 'root';
  name: string;
  type: 'folder' | 'image' | 'doc' | 'audio' | 'pdf';
  size: string;
  date: string;
  thumbnail?: string; // URL for image thumbnails
}

// Initial Mock Data
const INITIAL_FILES: FileSystemItem[] = [
  // Root Locations (virtual)
  { id: 'loc-iphone', parentId: 'root', name: 'On My iPhone', type: 'folder', size: '12 GB', date: 'Today' },
  { id: 'loc-cloud', parentId: 'root', name: 'iCloud Drive', type: 'folder', size: '45 GB', date: 'Yesterday' },
  { id: 'loc-trash', parentId: 'root', name: 'Recently Deleted', type: 'folder', size: '120 MB', date: 'Today' },

  // Inside On My iPhone
  { id: 'f-downloads', parentId: 'loc-iphone', name: 'Downloads', type: 'folder', size: '2 items', date: 'Today' },
  { id: 'f-docs', parentId: 'loc-iphone', name: 'Documents', type: 'folder', size: '4 items', date: 'Aug 20' },
  { id: 'f-pics', parentId: 'loc-iphone', name: 'Pictures', type: 'folder', size: '120 items', date: 'Aug 15' },
  
  // Inside Downloads
  { id: 'doc-resume', parentId: 'f-downloads', name: 'Resume.pdf', type: 'pdf', size: '2.4 MB', date: 'Today 9:41 AM' },
  { 
    id: 'img-wall', 
    parentId: 'f-downloads', 
    name: 'Wallpaper.jpg', 
    type: 'image', 
    size: '4.1 MB', 
    date: 'Yesterday', 
    thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&h=200&fit=crop' 
  },

  // Inside Documents
  { id: 'doc-proj', parentId: 'f-docs', name: 'Project Alpha.txt', type: 'doc', size: '12 KB', date: 'Aug 20' },
  { id: 'doc-notes', parentId: 'f-docs', name: 'Meeting Notes.txt', type: 'doc', size: '4 KB', date: 'Aug 18' },
  { id: 'aud-voice', parentId: 'f-docs', name: 'Voice Memo.m4a', type: 'audio', size: '1.2 MB', date: 'Aug 10' },

  // Inside Pictures
  { 
    id: 'img-cat', 
    parentId: 'f-pics', 
    name: 'Cat.jpg', 
    type: 'image', 
    size: '2.1 MB', 
    date: 'Aug 14', 
    thumbnail: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=200&h=200&fit=crop' 
  },
  { 
    id: 'img-dog', 
    parentId: 'f-pics', 
    name: 'Dog.jpg', 
    type: 'image', 
    size: '2.5 MB', 
    date: 'Aug 14', 
    thumbnail: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=200&h=200&fit=crop' 
  },
  { 
    id: 'img-forest', 
    parentId: 'f-pics', 
    name: 'Forest.jpg', 
    type: 'image', 
    size: '5.2 MB', 
    date: 'Aug 12', 
    thumbnail: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=200&h=200&fit=crop' 
  },
];

const FileManager: React.FC<{onClose: () => void}> = () => {
  const [currentPath, setCurrentPath] = useState<string[]>(['root']);
  const [files, setFiles] = useState<FileSystemItem[]>(INITIAL_FILES);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Selection & Clipboard State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [clipboard, setClipboard] = useState<{ids: string[], op: 'copy' | 'move'} | null>(null);

  // Rename & Context Menu State
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [contextMenu, setContextMenu] = useState<{x: number, y: number, fileId?: string} | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentFolderId = currentPath[currentPath.length - 1];
  const isRoot = currentFolderId === 'root';
  const currentFolderItem = files.find(f => f.id === currentFolderId);
  const folderName = isRoot ? 'Browse' : (currentFolderItem?.name || 'Folder');

  // Handle outside clicks for context menu and rename submit
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
        // If clicking outside context menu, close it
        setContextMenu(null);
        
        // If clicking outside input while renaming, submit
        if (renamingId && inputRef.current && !inputRef.current.contains(e.target as Node)) {
            submitRename();
        }
    };
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [renamingId, renameValue]);

  const displayedFiles = files.filter(f => {
    if (searchQuery) {
        return f.name.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return f.parentId === currentFolderId;
  });

  const navigateTo = (folderId: string) => {
    if (isSelectionMode || renamingId) return;
    setCurrentPath([...currentPath, folderId]);
    setSearchQuery('');
  };

  const navigateUp = () => {
    if (currentPath.length > 1) {
      setCurrentPath(currentPath.slice(0, -1));
    }
  };

  const createFolder = () => {
    if (isRoot) return;
    const name = prompt("New Folder Name:");
    if (name) {
        const newFolder: FileSystemItem = {
            id: `new-${Date.now()}`,
            parentId: currentFolderId,
            name: name,
            type: 'folder',
            size: '0 items',
            date: 'Just now'
        };
        setFiles([...files, newFolder]);
        setContextMenu(null);
    }
  };

  // Selection Logic
  const toggleSelect = (id: string) => {
      const newSet = new Set(selectedIds);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      setSelectedIds(newSet);
  };

  // Actions
  const handleAction = (op: 'copy' | 'move') => {
      const ids = contextMenu && contextMenu.fileId ? [contextMenu.fileId] : Array.from(selectedIds);
      if (ids.length === 0) return;
      setClipboard({ ids, op });
      setIsSelectionMode(false);
      setSelectedIds(new Set());
      setContextMenu(null);
  };

  const handleDelete = () => {
      const ids = contextMenu && contextMenu.fileId ? [contextMenu.fileId] : Array.from(selectedIds);
      if (ids.length === 0) return;
      
      if (confirm(`Delete ${ids.length} items?`)) {
          setFiles(files.filter(f => !ids.includes(f.id)));
          setSelectedIds(new Set());
          setIsSelectionMode(false);
          setContextMenu(null);
      }
  };

  const handlePaste = () => {
      if (!clipboard || isRoot) return;

      const itemsToProcess = files.filter(f => clipboard.ids.includes(f.id));
      let newFiles = [...files];

      if (clipboard.op === 'move' && clipboard.ids.includes(currentFolderId)) {
          alert("Cannot move a folder into itself.");
          return;
      }

      if (clipboard.op === 'move') {
          newFiles = newFiles.map(f => {
              if (clipboard.ids.includes(f.id)) {
                  return { ...f, parentId: currentFolderId, date: 'Just now' };
              }
              return f;
          });
          setClipboard(null);
      } else {
          const copies = itemsToProcess.map(item => {
              const extParts = item.name.split('.');
              const ext = extParts.length > 1 ? `.${extParts.pop()}` : '';
              const baseName = item.name.replace(ext, '');
              const newName = `${baseName} copy${Math.floor(Math.random()*100)}${ext}`;
              
              return {
                  ...item,
                  id: `copy-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                  parentId: currentFolderId,
                  name: newName,
                  date: 'Just now'
              } as FileSystemItem;
          });
          newFiles = [...newFiles, ...copies];
      }
      setFiles(newFiles);
      setContextMenu(null);
  };

  // Rename Logic
  const startRenaming = (fileId: string, currentName: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      setRenamingId(fileId);
      setRenameValue(currentName);
      setContextMenu(null);
  };

  const submitRename = () => {
      if (renamingId) {
          if (renameValue.trim()) {
            setFiles(files.map(f => f.id === renamingId ? { ...f, name: renameValue.trim() } : f));
          }
          setRenamingId(null);
      }
  };

  const handleContextMenu = (e: React.MouseEvent, fileId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const x = Math.min(e.clientX, window.innerWidth - 160); 
    const y = Math.min(e.clientY, window.innerHeight - 200);
    setContextMenu({ x, y, fileId });
  };

  const handleBackgroundContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isRoot) return;
    const x = Math.min(e.clientX, window.innerWidth - 160); 
    const y = Math.min(e.clientY, window.innerHeight - 150);
    setContextMenu({ x, y });
  };

  const getIcon = (item: FileSystemItem) => {
    const size = viewMode === 'grid' && !isRoot ? 48 : 24;

    if (viewMode === 'grid' && !isRoot && item.type === 'image' && item.thumbnail) {
       return (
         <div className="w-12 h-12 rounded-lg overflow-hidden shadow-sm border border-gray-100 bg-gray-100 flex items-center justify-center relative">
            <img src={item.thumbnail} alt={item.name} className="w-full h-full object-cover" />
         </div>
       );
    }

    switch(item.type) {
        case 'folder': return <Folder className="text-blue-500 fill-blue-500/20" size={size} />;
        case 'image': return <ImageIcon className="text-purple-500" size={size} />;
        case 'audio': return <Music className="text-pink-500" size={size} />;
        case 'pdf': return <FileText className="text-red-500" size={size} />;
        case 'doc': return <FileText className="text-blue-400" size={size} />;
        default: return <File className="text-gray-400" size={size} />;
    }
  };

  return (
    <div className="h-full bg-white flex flex-col relative" onContextMenu={handleBackgroundContextMenu}>
      {/* Header */}
      <div className="pt-20 px-4 pb-2 bg-white/95 backdrop-blur-md border-b border-gray-200 z-10 sticky top-0">
        <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1 min-w-[80px]">
                {!isRoot && !isSelectionMode && (
                    <button onClick={navigateUp} className="flex items-center text-blue-600 text-lg font-medium active:opacity-50">
                        <ChevronLeft size={24} />
                        Back
                    </button>
                )}
                {isSelectionMode && (
                     <button onClick={() => { setIsSelectionMode(false); setSelectedIds(new Set()); }} className="text-blue-600 font-medium text-lg">
                        Done
                     </button>
                )}
            </div>

            <h1 className="text-lg font-bold text-gray-900 truncate max-w-[150px]">
                {isSelectionMode ? `${selectedIds.size} Selected` : folderName}
            </h1>

            <div className="flex items-center gap-3 min-w-[80px] justify-end">
                {!isSelectionMode && !isRoot && (
                    <button onClick={createFolder} className="text-blue-600 active:opacity-50">
                        <FolderPlus size={22} />
                    </button>
                )}
                {!isSelectionMode && (
                    <button onClick={() => setViewMode(v => v === 'list' ? 'grid' : 'list')} className="text-blue-600">
                        {viewMode === 'list' ? <LayoutGrid size={20} /> : <ListIcon size={20} />}
                    </button>
                )}
                
                {!isSelectionMode ? (
                     <button onClick={() => setIsSelectionMode(true)} className="text-blue-600 font-medium border border-blue-600 rounded-full px-3 py-0.5 text-sm">
                        Select
                     </button>
                ) : null}
            </div>
        </div>

        {/* Search */}
        {!isSelectionMode && (
            <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search"
                    className="w-full bg-gray-100 rounded-lg py-2 pl-9 pr-4 text-sm outline-none focus:bg-gray-50 transition-colors"
                />
            </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4" onClick={() => setContextMenu(null)}>
         {isRoot && !searchQuery && !isSelectionMode && (
             <h2 className="text-xl font-bold mb-4 px-1">Locations</h2>
         )}

         {displayedFiles.length === 0 ? (
             <div className="h-64 flex flex-col items-center justify-center text-gray-400">
                 <Folder size={48} className="mb-2 opacity-20" />
                 <p>No files found</p>
             </div>
         ) : (
            <div className={viewMode === 'grid' && !isRoot ? "grid grid-cols-3 gap-4" : "flex flex-col gap-0"}>
                {displayedFiles.map((file) => {
                    const isSelected = selectedIds.has(file.id);
                    const isRenaming = renamingId === file.id;

                    return (
                        <div 
                            key={file.id} 
                            onContextMenu={(e) => handleContextMenu(e, file.id)}
                            className={`
                                group relative
                                ${viewMode === 'grid' && !isRoot 
                                    ? `flex flex-col items-center gap-2 p-2 rounded-xl transition-all ${isSelected ? 'bg-blue-50 ring-2 ring-blue-500' : 'hover:bg-gray-50 active:bg-gray-100'}`
                                    : `flex items-center gap-3 py-3 px-2 border-b border-gray-100 last:border-0 transition-colors ${isSelected ? 'bg-blue-50' : 'hover:bg-gray-50 active:bg-gray-100'}`
                                }
                            `}
                        >
                            {/* Selection Checkbox */}
                            {isSelectionMode && (
                                <div 
                                    className={`z-20 ${viewMode === 'grid' && !isRoot ? 'absolute top-2 right-2' : ''}`}
                                    onClick={(e) => { e.stopPropagation(); toggleSelect(file.id); }}
                                >
                                    {isSelected 
                                        ? <CheckCircle2 className="text-blue-500 fill-white" size={22} />
                                        : <Circle className="text-gray-300" size={22} />
                                    }
                                </div>
                            )}

                            {/* Icon Area - Click to Navigate */}
                            <div 
                                className="relative flex items-center justify-center cursor-pointer"
                                onClick={(e) => {
                                    if (isSelectionMode) { e.stopPropagation(); toggleSelect(file.id); return; }
                                    if (file.type === 'folder') navigateTo(file.id);
                                }}
                            >
                                {getIcon(file)}
                            </div>
                            
                            {/* Text Area - Double Click to Rename */}
                            <div 
                                className={`flex-1 min-w-0 cursor-pointer ${viewMode === 'grid' && !isRoot ? 'text-center w-full' : ''}`}
                                onClick={(e) => {
                                     if (isSelectionMode) { toggleSelect(file.id); return; }
                                     if (!isRenaming && file.type === 'folder') navigateTo(file.id);
                                }}
                                onDoubleClick={(e) => {
                                    e.stopPropagation();
                                    startRenaming(file.id, file.name);
                                }}
                            >
                                {isRenaming ? (
                                    <input 
                                        ref={inputRef}
                                        value={renameValue}
                                        onChange={(e) => setRenameValue(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && submitRename()}
                                        onClick={(e) => e.stopPropagation()} 
                                        autoFocus
                                        className={`bg-white border border-blue-500 rounded px-1 outline-none text-gray-900 w-full ${viewMode === 'grid' && !isRoot ? 'text-xs text-center' : 'text-base'}`}
                                    />
                                ) : (
                                    <>
                                        <h3 className={`font-medium text-gray-900 truncate select-none ${viewMode === 'grid' && !isRoot ? 'text-xs max-w-full leading-tight' : 'text-base'}`}>
                                            {file.name}
                                        </h3>
                                        {(viewMode === 'list' || isRoot) && (
                                            <p className="text-xs text-gray-400 flex items-center gap-2 select-none">
                                                {file.date} {(!isRoot || viewMode === 'list') && <span>• {file.size}</span>}
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>

                            {!isSelectionMode && (viewMode === 'list' || isRoot) && file.type === 'folder' && !isRenaming && (
                                <div onClick={() => navigateTo(file.id)} className="cursor-pointer">
                                    <ChevronLeft className="text-gray-300 rotate-180" size={18} />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
         )}
      </div>

      {/* Context Menu */}
      {contextMenu && (
          <div 
            className="fixed z-50 w-48 bg-white/95 backdrop-blur-xl rounded-xl shadow-xl border border-gray-200/50 overflow-hidden animate-in fade-in zoom-in-95 duration-100 origin-top-left"
            style={{ top: contextMenu.y, left: contextMenu.x }}
          >
              <div className="p-1.5 flex flex-col gap-0.5">
                  {contextMenu.fileId ? (
                      <>
                        <button onClick={() => { setContextMenu(null); toggleSelect(contextMenu.fileId!); setIsSelectionMode(true); }} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-left">
                            <CheckCircle2 size={16} /> Select
                        </button>
                        <button onClick={() => { startRenaming(contextMenu.fileId!, files.find(f => f.id === contextMenu.fileId)?.name || ''); }} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-left">
                            <Edit2 size={16} /> Rename
                        </button>
                        <div className="h-px bg-gray-100 my-1 mx-2" />
                        <button onClick={() => handleAction('copy')} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-left">
                            <Copy size={16} /> Copy
                        </button>
                        <button onClick={() => handleAction('move')} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-left">
                            <Move size={16} /> Move
                        </button>
                        <div className="h-px bg-gray-100 my-1 mx-2" />
                        <button onClick={handleDelete} className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors text-left">
                            <Trash2 size={16} /> Delete
                        </button>
                      </>
                  ) : (
                      <>
                        <button onClick={createFolder} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-left">
                            <FolderPlus size={16} /> New Folder
                        </button>
                        {clipboard && (
                            <button onClick={handlePaste} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors text-left">
                                <ClipboardPaste size={16} /> Paste Here
                            </button>
                        )}
                      </>
                  )}
              </div>
          </div>
      )}

      {/* Footer */}
      <div className="bg-gray-50/90 backdrop-blur border-t border-gray-200 p-3 px-6 z-10">
          {/* Default Footer */}
          {!isSelectionMode && !clipboard && (
            <div className="flex justify-between items-center">
                <div className="text-xs text-gray-500 font-medium">
                    {displayedFiles.length} item{displayedFiles.length !== 1 ? 's' : ''}
                </div>
                {!isRoot && (
                    <button onClick={createFolder} className="text-blue-600 flex items-center gap-1 active:opacity-50">
                        <Folder size={20} />
                        <Plus size={10} className="-ml-2 -mt-2 bg-blue-600 text-white rounded-full" />
                    </button>
                )}
            </div>
          )}
          {/* Selection Actions */}
          {isSelectionMode && (
              <div className="flex justify-around items-center text-blue-600">
                  <button onClick={() => handleAction('copy')} disabled={selectedIds.size === 0} className="flex flex-col items-center gap-1 text-xs disabled:text-gray-400 disabled:opacity-50">
                      <Copy size={20} />
                      Copy
                  </button>
                  <button onClick={() => handleAction('move')} disabled={selectedIds.size === 0} className="flex flex-col items-center gap-1 text-xs disabled:text-gray-400 disabled:opacity-50">
                      <Move size={20} />
                      Move
                  </button>
                  <button onClick={handleDelete} disabled={selectedIds.size === 0} className="flex flex-col items-center gap-1 text-xs text-red-500 disabled:text-gray-400 disabled:opacity-50">
                      <Trash2 size={20} />
                      Delete
                  </button>
                  {selectedIds.size === 1 && (
                      <button 
                        onClick={() => {
                            const id = Array.from(selectedIds)[0] as string;
                            const file = files.find(f => f.id === id);
                            if (file) startRenaming(id, file.name);
                            setIsSelectionMode(false);
                            setSelectedIds(new Set());
                        }} 
                        className="flex flex-col items-center gap-1 text-xs"
                      >
                         <Edit2 size={20} />
                         Rename
                      </button>
                  )}
              </div>
          )}

          {!isSelectionMode && clipboard && (
              <div className="flex justify-between items-center">
                   <button onClick={() => setClipboard(null)} className="text-gray-500 flex items-center gap-1 text-sm bg-gray-200/50 px-3 py-1.5 rounded-full">
                        <XIcon size={16} /> Cancel
                   </button>
                   <div className="text-xs text-gray-400">
                       {clipboard.ids.length} item{clipboard.ids.length !== 1 ? 's' : ''} to {clipboard.op}
                   </div>
                   <button 
                        onClick={handlePaste} 
                        disabled={isRoot}
                        className="bg-blue-600 text-white px-4 py-1.5 rounded-full text-sm font-medium flex items-center gap-2 shadow-lg shadow-blue-200 disabled:bg-gray-300 disabled:shadow-none"
                   >
                        <ClipboardPaste size={16} />
                        Paste Here
                   </button>
              </div>
          )}
      </div>
    </div>
  );
};

export default FileManager;