export interface AppDefinition {
  id: string;
  name: string;
  icon: string; // Lucide icon name or emoji
  color: string;
  description: string;
  category: 'Productivity' | 'Utilities' | 'AI' | 'Entertainment';
  price: string;
  isPreInstalled?: boolean;
}

export interface AppInstanceProps {
  isOpen: boolean;
  onClose: () => void;
  isMinimized: boolean;
}

export interface InstalledApp extends AppDefinition {
  installedAt: number;
}
