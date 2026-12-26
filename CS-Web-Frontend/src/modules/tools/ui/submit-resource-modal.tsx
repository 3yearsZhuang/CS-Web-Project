'use client';

/**
 * @file SubmitResourceModal — 提交资源弹窗（资源站子组件）
 *
 * 从 `app/tools/resource/page.tsx` 拆出（GENERAL 2.4「组件 > 500 行拆分」）。
 * 仅负责渲染；状态与逻辑由父页面注入的 `ResourcesState` 提供（GENERAL 2.2）。
 */

import { motion, AnimatePresence } from 'motion/react';
import { X, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button, ArkDivider } from '@/components';
import { INPUT_CLASS } from '@/shared/utils/ui-constants';
import { TECH_TAGS } from '@/shared/utils/tech-tags';
import { EASE } from '@/shared/utils/ui-constants';
import type { ResourcesState, ResourceType } from './hooks/use-resources';
import { resourceUpload } from './resource-upload';
import { resourceTypeLabel } from './hooks/use-resources';

export function SubmitResourceModal(props: ResourcesState) {
  const t = useTranslations('toolsResource');
  const {
    showSubmit,
    submitSuccess,
    submitError,
    submitLoading,
    fileMode,
    chooseFileMode,
    selectedFile,
    selectFile,
    form,
    setForm,
    handleSubmit,
    closeSubmit,
  } = props;

  return (
    <AnimatePresence>
      {showSubmit && (
        <motion.div
          className="fixed inset-0 z-[var(--z-header)] flex items-center justify-center bg-black/70 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeSubmit}
        >
          <motion.div
            className="bg-[var(--background)] border border-[var(--border)] w-full max-w-lg mx-4 max-h-[85vh] overflow-y-auto"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-[var(--border)]">
              <h2 className="display-serif text-[20px] text-[var(--foreground)]">
                {t('submit')}
                <ArkDivider className="ml-2">Submit</ArkDivider>
              </h2>
              <button
                onClick={closeSubmit}
                aria-label={t('close')}
                disabled={submitLoading}
                className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitSuccess ? (
              <div className="p-6 text-center">
                <p className="display-serif text-[18px] text-emerald-500 mb-2">{t('successTitle')}</p>
                <p className="text-[13px] text-[var(--muted-foreground)] mb-4">{t('successDesc')}</p>
                <Button
                  variant="primary-outline"
                  type="button"
                  onClick={closeSubmit}
                >
                  {t('close')}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <fieldset disabled={submitLoading} className="flex gap-2">
                  {[false, true].map((mode) => (
                    <Button
                      key={String(mode)}
                      variant={mode === fileMode ? 'primary-outline' : 'outline'}
                      type="button"
                      size="sm"
                      aria-pressed={mode === fileMode}
                      onClick={() => { if (mode !== fileMode) chooseFileMode(mode); }}
                    >
                      {mode ? t('fileMode') : t('linkMode')}
                    </Button>
                  ))}
                </fieldset>
                {fileMode && (
                  <fieldset disabled={submitLoading} className="space-y-3">
                    <p className="text-[13px] text-[var(--muted-foreground)]">{t('fileHint')}</p>
                    {selectedFile ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] flex-1 truncate">{selectedFile.name}</span>
                        <Button type="button" variant="outline-danger" size="xs" onClick={() => selectFile(null)}>
                          {t('remove')}
                        </Button>
                      </div>
                    ) : (
                      <label className="relative flex items-center gap-2 cursor-pointer focus-within:underline">
                        <Upload className="w-4 h-4" />
                        {t('uploadBtn')}
                        <input
                          type="file"
                          accept={resourceUpload.accept}
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) selectFile(file);
                          }}
                        />
                      </label>
                    )}
                  </fieldset>
                )}
                <fieldset disabled={submitLoading} className="space-y-4">
                    <div>
                      <label className="block meta-mono text-[11px] text-[var(--muted-foreground)] mb-1.5">{t('fldTitle')}</label>
                      <input
                        type="text"
                        value={form.title}
                        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                        required={!fileMode}
                        maxLength={200}
                        className={`${INPUT_CLASS} px-3 py-2 text-[14px]`}
                        placeholder={t('phTitle')}
                      />
                    </div>

                    {!fileMode && (
                      <div>
                        <label className="block meta-mono text-[11px] text-[var(--muted-foreground)] mb-1.5">{t('fldUrl')}</label>
                        <input
                          type="url"
                          value={form.url}
                          onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                          required
                          maxLength={2000}
                          className={`${INPUT_CLASS} px-3 py-2 text-[14px]`}
                          placeholder="https://..."
                        />
                      </div>
                    )}

                    <div>
                      <label className="block meta-mono text-[11px] text-[var(--muted-foreground)] mb-1.5">{t('fldDesc')}</label>
                      <textarea
                        value={form.description}
                        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                        maxLength={5000}
                        rows={3}
                        className={`${INPUT_CLASS} px-3 py-2 text-[14px] resize-none`}
                        placeholder={t('phDesc')}
                      />
                    </div>

                    <div>
                      <label className="block meta-mono text-[11px] text-[var(--muted-foreground)] mb-1.5">{t('fldType')}</label>
                      <select
                        value={form.resourceType}
                        onChange={(e) => setForm((f) => ({ ...f, resourceType: e.target.value as ResourceType }))}
                        className={`${INPUT_CLASS} px-3 py-2 text-[14px] appearance-none pr-8 cursor-pointer`}
                      >
                        {(['article', 'video', 'course', 'tool', 'book', 'other'] as const).map((key) => (
                          <option key={key} value={key}>{resourceTypeLabel(t, key)}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block meta-mono text-[11px] text-[var(--muted-foreground)] mb-1.5">{t('fldTechTags')}</label>
                      <div className="flex flex-wrap gap-2">
                        {TECH_TAGS.map((tag) => (
                          <button
                            key={tag.key}
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                techTags: f.techTags.includes(tag.key)
                                  ? f.techTags.filter((t) => t !== tag.key)
                                  : [...f.techTags, tag.key],
                              }))
                            }
                            className={`text-[11px] px-2 py-1 border transition-colors ${
                              form.techTags.includes(tag.key)
                                ? 'border-[var(--primary)] text-[var(--primary)] bg-[var(--primary)]/5'
                                : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/40'
                            }`}
                          >
                            {tag.label}
                          </button>
                        ))}
                      </div>
                    </div>
                </fieldset>

                {submitError && <p role="alert" className="text-[13px] text-red-400">{submitError}</p>}

                <Button
                  variant="primary-outline"
                  type="submit"
                  disabled={submitLoading || (fileMode && !selectedFile)}
                  className="w-full"
                >
                  {submitLoading ? t('submitting') : t('submitReview')}
                </Button>

                <p className="meta-mono text-[10px] text-[var(--muted-foreground)] text-center">
                  {t('pendingHint')}
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
