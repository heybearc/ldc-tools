import { prisma } from '@/lib/prisma';
import { parseImageDataUrl, type StoredImage } from '@/lib/image-data';
import { validateProcessTemplate, type ProcessTemplateInput } from '@/lib/processes';

export const processStepsInclude = {
  orderBy: { position: 'asc' as const },
  include: {
    images: {
      orderBy: { position: 'asc' as const },
      select: { id: true, mimeType: true, position: true },
    },
  },
};

export interface PreparedStep {
  title: string;
  detail: string;
  explanation: string | null;
  referenceUrl: string | null;
  referenceLabel: string | null;
  images: StoredImage[];
}

export interface PreparedProcess extends Omit<ProcessTemplateInput, 'steps'> {
  steps: PreparedStep[];
}

export function processStepCreates(steps: PreparedStep[]) {
  return steps.map((step, index) => ({
    position: index,
    title: step.title,
    detail: step.detail,
    explanation: step.explanation,
    referenceUrl: step.referenceUrl,
    referenceLabel: step.referenceLabel,
    ...(step.images.length > 0
      ? {
          images: {
            create: step.images.map((image, position) => ({
              position,
              mimeType: image.mimeType,
              fileData: image.fileData,
            })),
          },
        }
      : {}),
  }));
}

export async function prepareProcessTemplate(
  body: Record<string, unknown>,
  templateId: string | null,
): Promise<{ ok: true; value: PreparedProcess } | { ok: false; error: string }> {
  const parsed = validateProcessTemplate(body);
  if (!parsed.ok) return parsed;

  const keepIds = parsed.value.steps.flatMap((step) => step.images.flatMap((image) => (image.id ? [image.id] : [])));
  const kept = keepIds.length > 0 && templateId
    ? await prisma.processStepImage.findMany({
        where: { id: { in: keepIds }, step: { templateId } },
        select: { id: true, mimeType: true, fileData: true },
      })
    : [];
  const byId = new Map(kept.map((row) => [row.id, row]));

  const steps: PreparedStep[] = [];
  for (const step of parsed.value.steps) {
    const images: StoredImage[] = [];
    for (const image of step.images) {
      if (image.dataUrl) {
        const parsedImage = parseImageDataUrl(image.dataUrl);
        if (!parsedImage.ok) return parsedImage;
        images.push(parsedImage.image);
        continue;
      }
      const row = image.id ? byId.get(image.id) : undefined;
      if (!row) return { ok: false, error: 'A screenshot on this process could not be kept' };
      images.push({ mimeType: row.mimeType, fileData: row.fileData });
    }
    steps.push({
      title: step.title,
      detail: step.detail,
      explanation: step.explanation,
      referenceUrl: step.referenceUrl,
      referenceLabel: step.referenceLabel,
      images,
    });
  }

  return { ok: true, value: { ...parsed.value, steps } };
}
