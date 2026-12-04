import config from '@/config/app-config.json';

export interface ModuleEntry {
  id: string;
  path: string;
  enabled: boolean;
  titleKey?: string;
}

export function getModules(): ModuleEntry[] {
  return (config.modules || []) as ModuleEntry[];
}

export function getEnabledModules(): ModuleEntry[] {
  return getModules().filter((m) => m.enabled);
}

export function getModuleTitle(module: ModuleEntry): string {
  const key = module.titleKey || module.id;
  const moduleTexts = config.moduleTexts as Record<string, string>;
  return moduleTexts[key] || module.id;
}

const moduleRegistry = {
  getModules,
  getEnabledModules,
  getModuleTitle,
};

export default moduleRegistry;
