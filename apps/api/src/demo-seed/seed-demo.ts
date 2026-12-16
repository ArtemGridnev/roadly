import { PrismaClient } from '@prisma/client';
import { demoContacts, otherContacts, requests } from './demo-data';

const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(days: number, now: Date) {
  return new Date(now.getTime() - days * DAY_MS);
}

function pickVoters(index: number, count: number, demoVoters: string[]) {
  const others = otherContacts.map((contact) => contact.externalId);
  const rotated = [
    ...others.slice(index % others.length),
    ...others.slice(0, index % others.length),
  ];
  return [...demoVoters, ...rotated.slice(0, count - demoVoters.length)];
}

export async function seedDemo(
  prisma: PrismaClient,
  slug: string,
  now = new Date(),
) {
  const workspace = await prisma.workspace.findUniqueOrThrow({
    where: { slug },
  });
  const demoMember = await prisma.workspaceMember.findFirst({
    where: { workspaceId: workspace.id, agent: { isDemo: true } },
  });
  if (!demoMember) {
    throw new Error(`Workspace "${slug}" has no demo agent member`);
  }

  const contacts = [...demoContacts, ...otherContacts];

  await prisma.$transaction(
    async (tx) => {
      await tx.featureRequest.deleteMany({
        where: { workspaceId: workspace.id },
      });
      await tx.contact.deleteMany({
        where: {
          workspaceId: workspace.id,
          externalId: { notIn: contacts.map((contact) => contact.externalId) },
        },
      });

      const contactIds = new Map<string, string>();
      for (const [index, contact] of contacts.entries()) {
        const data = {
          name: contact.name,
          email: contact.email,
          emailVerifiedAt: daysAgo(140 - index * 3, now),
        };
        const saved = await tx.contact.upsert({
          where: {
            workspaceId_externalId: {
              workspaceId: workspace.id,
              externalId: contact.externalId,
            },
          },
          update: data,
          create: {
            ...data,
            workspaceId: workspace.id,
            externalId: contact.externalId,
            createdAt: daysAgo(140 - index * 3, now),
          },
        });
        contactIds.set(contact.externalId, saved.id);
      }

      for (const [index, request] of requests.entries()) {
        const createdAt = daysAgo(request.daysAgo, now);
        const created = await tx.featureRequest.create({
          data: {
            workspaceId: workspace.id,
            title: request.title,
            description: request.description,
            status: request.status,
            createdAt,
            authorId: request.author ? contactIds.get(request.author) : null,
            authorVerified: request.author !== null,
          },
        });

        const voters = pickVoters(index, request.votes, request.demoVoters);
        await tx.vote.createMany({
          data: voters.map((externalId, voteIndex) => ({
            requestId: created.id,
            contactId: contactIds.get(externalId)!,
            createdAt: new Date(
              createdAt.getTime() +
                ((voteIndex + 1) / (voters.length + 1)) *
                  (now.getTime() - createdAt.getTime()),
            ),
          })),
        });
      }
    },
    { timeout: 60_000 },
  );

  return {
    workspace: workspace.slug,
    contacts: contacts.length,
    requests: requests.length,
    votes: requests.reduce((sum, request) => sum + request.votes, 0),
  };
}
