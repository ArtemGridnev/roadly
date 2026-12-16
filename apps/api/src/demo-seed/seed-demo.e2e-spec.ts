import { prisma } from '../../test/prisma-test-client';
import {
  createAgent,
  createContact,
  createFeatureRequest,
  createWorkspace,
} from 'test/utils/seed';
import { requests } from './demo-data';
import { seedDemo } from './seed-demo';

async function createDemoWorkspace(slug: string) {
  const workspace = await createWorkspace({ slug });
  const agent = await createAgent({ isDemo: true });
  await prisma.workspaceMember.create({
    data: { workspaceId: workspace.id, agentId: agent.id },
  });
  return workspace;
}

function countVotes(workspaceId: string) {
  return prisma.vote.count({ where: { request: { workspaceId } } });
}

describe('seedDemo', () => {
  it('replaces the workspace data and gives the same result when run again', async () => {
    const workspace = await createDemoWorkspace('acme-notes');
    const alice = await createContact(workspace.id, { externalId: 'alice' });
    const visitor = await createContact(workspace.id, {
      externalId: 'visitor',
    });
    await createFeatureRequest(workspace.id, {
      title: 'Left by a visitor',
      authorId: visitor.id,
    });

    await seedDemo(prisma, 'acme-notes');
    await seedDemo(prisma, 'acme-notes');

    const titles = await prisma.featureRequest.findMany({
      where: { workspaceId: workspace.id },
      select: { title: true },
    });
    expect(titles.map(({ title }) => title).sort()).toEqual(
      requests.map(({ title }) => title).sort(),
    );
    expect(await countVotes(workspace.id)).toBe(
      requests.reduce((sum, request) => sum + request.votes, 0),
    );
    expect(
      await prisma.contact.findUnique({ where: { id: visitor.id } }),
    ).toBeNull();
    expect(
      await prisma.contact.findUnique({ where: { id: alice.id } }),
    ).toMatchObject({ name: 'Alice Johnson', email: 'alice@example.com' });
  });

  it('refuses a workspace without a demo agent member', async () => {
    const workspace = await createWorkspace({ slug: 'customer' });
    const agent = await createAgent();
    await prisma.workspaceMember.create({
      data: { workspaceId: workspace.id, agentId: agent.id },
    });
    await createFeatureRequest(workspace.id);

    await expect(seedDemo(prisma, 'customer')).rejects.toThrow(
      'has no demo agent member',
    );
    expect(
      await prisma.featureRequest.count({
        where: { workspaceId: workspace.id },
      }),
    ).toBe(1);
  });

  it('leaves other workspaces alone', async () => {
    await createDemoWorkspace('acme-notes');
    const other = await createWorkspace({ slug: 'other' });
    const contact = await createContact(other.id, { externalId: 'alice' });
    const request = await createFeatureRequest(other.id, {
      authorId: contact.id,
    });
    await prisma.vote.create({
      data: { contactId: contact.id, requestId: request.id },
    });

    await seedDemo(prisma, 'acme-notes');

    expect(
      await prisma.featureRequest.count({ where: { workspaceId: other.id } }),
    ).toBe(1);
    expect(
      await prisma.contact.count({ where: { workspaceId: other.id } }),
    ).toBe(1);
    expect(await countVotes(other.id)).toBe(1);
  });
});
