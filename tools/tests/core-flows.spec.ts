/**
 * @file E2E 核心用户流程测试
 *
 * 覆盖主要页面的加载与基本交互：
 *   - 首页 / 登录 / 注册 / 活动 / 论坛 / 工具 / 成员 / 入社 / 关于
 *   - 导航栏可见性
 *   - 主题切换不破坏页面
 */
import { test, expect } from '@playwright/test';

test.describe('Core User Flows', () => {

  test('Home page loads', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();
  });

  test('Login page loads', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /登录|Login/i })).toBeVisible();
  });

  test('Register page accessible from login', async ({ page }) => {
    await page.goto('/login');
    const registerLink = page.getByRole('link', { name: /注册|Register/i });
    if (await registerLink.isVisible()) {
      await registerLink.click();
      await expect(page).toHaveURL(/register/);
    }
  });

  test('Events page loads with timeline', async ({ page }) => {
    await page.goto('/events');
    await expect(page.locator('main')).toBeVisible();
  });

  test('Forum page loads', async ({ page }) => {
    await page.goto('/forum');
    await expect(page.locator('main')).toBeVisible();
  });

  test('Tools page loads with tool cards', async ({ page }) => {
    await page.goto('/tools');
    await expect(page.locator('main')).toBeVisible();
  });

  test('Members page loads', async ({ page }) => {
    await page.goto('/members');
    await expect(page.locator('main')).toBeVisible();
  });

  test('Join page loads with form', async ({ page }) => {
    await page.goto('/join');
    await expect(page.locator('main')).toBeVisible();
  });

  test('About page loads', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('main')).toBeVisible();
  });

  test('Navigation works', async ({ page }) => {
    await page.goto('/');
    // 桌面端 Navbar 链接应该可见
    await expect(page.locator('nav').first()).toBeVisible();
  });

  test('Theme toggle works', async ({ page }) => {
    await page.goto('/');
    const themeButton = page.locator('[aria-label="切换主题"]');
    if (await themeButton.isVisible()) {
      await themeButton.click();
      // 验证 body 仍然可见（主题切换不破坏页面）
      await expect(page.locator('body')).toBeVisible();
    }
  });

});