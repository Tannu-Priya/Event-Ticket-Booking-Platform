import { seedInitialData } from '../src/config/seed';
import { EventRepository } from '../src/repositories/eventRepository';
import { UserRepository } from '../src/repositories/userRepository';
import { createTestDb, TestDbContext } from './testHelper';

describe('seedInitialData', () => {
  let ctx: TestDbContext;

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('seeds admin, demo user, and sample events idempotently', async () => {
    await seedInitialData(ctx.db);
    await seedInitialData(ctx.db);

    const userRepo = new UserRepository(ctx.db);
    const eventRepo = new EventRepository(ctx.db);

    const admin = userRepo.findByEmail('admin@eventhub.com');
    const user = userRepo.findByEmail('user@eventhub.com');

    expect(admin?.role).toBe('admin');
    expect(user?.role).toBe('user');
    expect(eventRepo.findAll()).toHaveLength(4);
  });
});
