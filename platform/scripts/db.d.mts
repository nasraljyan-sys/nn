export function adminUrl(): string;
export function testDatabaseName(): string;
export function databaseUrl(name: string): string;
export function listMigrations(): Promise<string[]>;
export function resetDatabase(name?: string, options?: { seed?: boolean }): Promise<string>;
