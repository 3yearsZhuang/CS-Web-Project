/**
 * @file 社区发帖业务流程 E2E 断言
 *
 * 覆盖核心链路：
 *   - 已登录用户进入发帖页，表单可见
 *   - 填写版块/标题/正文后提交，成功跳转到主题详情页
 *   - 标题过短时前端校验拦截提交
 *   - 主题详情页展示刚发布的标题
 *
 * 依赖 globalSetup 保存的 storageState（已登录 member 账号）。
 * 测试间使用唯一标题避免冲突。
 */
import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { STORAGE_STATE_PATH } from './global-setup';

/** 进入发帖页并尝试选中第一个可用版块；无版块时返回 false（调用方 test.skip） */
async function pickFirstCategory(page: Page): Promise<boolean> {
  const categorySelect = page.locator('#category-select');
  // 首次访问在 dev server 下需按需编译，放宽到 30s
  await expect(categorySelect).toBeVisible({ timeout: 30000 });
  const options = await categorySelect.locator('option').all();
  for (const opt of options) {
    const val = await opt.getAttribute('value');
    if (val && val.trim() !== '') {
      await categorySelect.selectOption(val);
      return true;
    }
  }
  return false;
}

test.describe('社区发帖业务流程', () => {
  test.use({ storageState: STORAGE_STATE_PATH });

  test('发帖成功并跳转到主题详情页', async ({ page }) => {
    await page.goto('/community/new');
    await expect(page.getByRole('main').first()).toBeVisible({ timeout: 15000 });

    if (!(await pickFirstCategory(page))) {
      test.skip(true, '无可用版块（E2E 新库未 seed 版块），跳过发帖测试');
      return;
    }

    const uniqueTitle = `E2E 测试主题 ${Date.now()}`;
    await page.locator('#title-input').fill(uniqueTitle);
    await page.locator('textarea').last().fill('这是 E2E 自动化测试发布的主题正文内容，用于验证发帖流程。');

    await page.getByRole('button', { name: /发布内容|Publish/i }).click();

    // 成功跳转到主题详情页 /community/<id>
    await expect(page).toHaveURL(/\/community\/\d+/, { timeout: 15000 });
    await expect(page.getByRole('main').first()).toBeVisible();
    await expect(page.locator('main').last()).toContainText(uniqueTitle, { timeout: 5000 });
  });

  test('标题过短时前端校验拦截提交', async ({ page }) => {
    await page.goto('/community/new');
    await expect(page.getByRole('main').first()).toBeVisible({ timeout: 15000 });

    if (!(await pickFirstCategory(page))) {
      test.skip(true, '无可用版块（E2E 新库未 seed 版块），跳过');
      return;
    }

    await page.locator('#title-input').fill('ab');
    await page.locator('textarea').last().fill('足够长的正文内容用于通过正文校验。');
    await page.getByRole('button', { name: /发布内容|Publish/i }).click();

    // 应停留在发帖页
    await expect(page).toHaveURL(/\/community\/new/, { timeout: 5000 });
  });

  test('未填写正文时无法提交', async ({ page }) => {
    await page.goto('/community/new');
    await expect(page.getByRole('main').first()).toBeVisible({ timeout: 15000 });

    if (!(await pickFirstCategory(page))) {
      test.skip(true, '无可用版块（E2E 新库未 seed 版块），跳过');
      return;
    }

    await page.locator('#title-input').fill('有效的测试标题');
    await page.getByRole('button', { name: /发布内容|Publish/i }).click();

    // 应停留在发帖页
    await expect(page).toHaveURL(/\/community\/new/, { timeout: 5000 });
  });
});
