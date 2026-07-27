import { NextResponse } from 'next/server';
import { updateQuestion, deleteQuestion, type QuestionInput } from '@/modules/tools/server/exam';
import { requireAdmin } from '@/modules/admin/server';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';
import { updateQuestionSchema } from '@/lib/shared/schemas';

export const runtime = 'nodejs';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string; qid: string }> },
) {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`exam-question-put:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const { qid } = await params;
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = updateQuestionSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }

  const input: Partial<QuestionInput> = result.data;

  try {
    const question = updateQuestion(qid, input);
    return NextResponse.json({ question });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; qid: string }> },
) {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`exam-question-delete:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const { qid } = await params;
  try {
    deleteQuestion(qid);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}