import type { CardforgeApplication as ApplicationContract } from './application/ApplicationContract';
import { CardforgeApplication } from './application/CardforgeApplication';
import { CryptoIdGenerator } from './infrastructure/ids/CryptoIdGenerator';
import { SystemClock } from './infrastructure/ids/SystemClock';
import { LocalStorageCardRepository } from './infrastructure/persistence/LocalStorageCardRepository';
import { LocalStorageCardTemplateRepository } from './infrastructure/persistence/LocalStorageCardTemplateRepository';
import { LocalStorageCollectionRepository } from './infrastructure/persistence/LocalStorageCollectionRepository';
import { LocalStorageWorkspaceBackupRepository } from './infrastructure/persistence/LocalStorageWorkspaceBackupRepository';
import { LocalStorageWorkspaceStore } from './infrastructure/persistence/LocalStorageWorkspaceStore';
import { StarterWorkspaceSeeder } from './infrastructure/persistence/StarterWorkspaceSeeder';

export async function createApplication(): Promise<ApplicationContract> {
  const workspaceStore = new LocalStorageWorkspaceStore(window.localStorage);
  const collectionRepository = new LocalStorageCollectionRepository(workspaceStore);
  const cardTemplateRepository = new LocalStorageCardTemplateRepository(workspaceStore);
  const cardRepository = new LocalStorageCardRepository(workspaceStore);
  const workspaceBackupRepository = new LocalStorageWorkspaceBackupRepository(workspaceStore);
  const application = new CardforgeApplication(
    collectionRepository,
    cardTemplateRepository,
    cardRepository,
    workspaceBackupRepository,
    new CryptoIdGenerator(),
    new SystemClock(),
  );
  const starterWorkspaceSeeder = new StarterWorkspaceSeeder(application, workspaceStore);
  await starterWorkspaceSeeder.seed();
  return application;
}
