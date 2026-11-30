import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PublishStudioView from '../../src/views/app/PublishStudioView.vue';
import { i18n } from '../../src/i18n';
import { defaultSettings } from '../../src/tauri/types/config';
import type { PublishItem } from '../../src/tauri/types/publish';

const invokeMock = vi.fn();
const revealPathMock = vi.fn();

vi.mock('@tauri-apps/api/core', () => ({
  invoke: (...args: unknown[]) => invokeMock(...args),
  convertFileSrc: (path: string) => `asset://${path}`,
}));

vi.mock('../../src/stores/settings', () => ({
  useSettingsStore: () => ({
    settings: structuredClone(defaultSettings),
  }),
}));

vi.mock('../../src/composables/useDialog', () => ({
  useDialog: () => ({
    openPathDialog: vi.fn().mockResolvedValue(null),
  }),
}));

vi.mock('../../src/composables/useOpener', () => ({
  useOpener: () => ({
    revealPath: (...args: unknown[]) => revealPathMock(...args),
  }),
}));

function makeClip(overrides: Partial<PublishItem> = {}): PublishItem {
  return {
    id: 'clip-1',
    videoPath: '/tmp/short_1.mp4',
    thumbnailPath: null,
    sourceTitle: 'Podcast Viral Moment',
    sourceUrl: 'https://youtube.com/watch?v=123',
    viralityScore: 94,
    hookText: 'NOBODY TALKS ABOUT THIS',
    reason: 'Strong opening hook',
    youtubeTitle: 'Why 99% Fail at Automation',
    youtubeDescription: 'Full breakdown #shorts',
    tiktokCaption: 'Agree or disagree? #fyp',
    instagramCaption: 'Save this! #reels',
    hashtags: ['shorts', 'fyp'],
    scheduledAt: null,
    createdAt: 1700000000,
    youtube: { enabled: true, status: 'pending', lastError: null, postedAt: null },
    tiktok: { enabled: true, status: 'scheduled', lastError: null, postedAt: null },
    instagram: { enabled: true, status: 'posted', lastError: null, postedAt: 1700001000 },
    ...overrides,
  };
}

async function mountStudio(clips: PublishItem[]) {
  invokeMock.mockImplementation((cmd: string, payload?: Record<string, unknown>) => {
    if (cmd === 'publish_queue_list') {
      return Promise.resolve(clips);
    }
    if (cmd === 'publish_auth_status') {
      return Promise.resolve({
        youtubeConnected: true,
        tiktokConnected: false,
        instagramConnected: true,
      });
    }
    if (cmd === 'publish_retry_failed') {
      const target = clips.find(c => c.id === payload?.id) ?? clips[0];
      return Promise.resolve(target);
    }
    if (cmd === 'publish_reset_failed_all') {
      return Promise.resolve(1);
    }
    if (cmd === 'publish_export_pack') {
      return Promise.resolve('/tmp/short_1_publish_pack.txt');
    }
    if (cmd === 'publish_disconnect_platform') {
      return Promise.resolve({
        youtubeConnected: false,
        tiktokConnected: false,
        instagramConnected: true,
      });
    }
    if (cmd === 'publish_queue_update') {
      const target = clips.find(c => c.id === payload?.id) ?? clips[0];
      return Promise.resolve(target);
    }
    return Promise.resolve([]);
  });

  const wrapper = mount(PublishStudioView, {
    global: {
      plugins: [i18n],
      stubs: {
        RouterLink: RouterLinkStub,
        BaseSubNav: {
          template: '<div><slot name="title" /><slot /></div>',
        },
      },
    },
  });

  await flushPromises();
  return wrapper;
}

describe('PublishStudioView', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    invokeMock.mockReset();
    revealPathMock.mockReset();
  });

  it('loads queue and platform auth status and renders clip cards', async () => {
    const wrapper = await mountStudio([makeClip()]);

    expect(wrapper.text()).toContain('Viral Publish Studio');
    expect(wrapper.text()).toContain('Why 99% Fail at Automation');
    expect(wrapper.text()).toContain('94/100 Viral');
    expect(wrapper.text()).toContain('NOBODY TALKS ABOUT THIS');
    expect(wrapper.find('dialog[aria-labelledby="publish-editor-title"]').exists()).toBe(true);
  });

  it('filters by failed status pill, searches clips, and resets empty filter states', async () => {
    const readyClip = makeClip({
      id: 'clip-ready',
      youtubeTitle: 'Alpha Growth Strategy',
      hookText: 'ALPHA HOOK',
      youtube: { enabled: true, status: 'pending', lastError: null, postedAt: null },
      tiktok: { enabled: true, status: 'pending', lastError: null, postedAt: null },
      instagram: { enabled: true, status: 'pending', lastError: null, postedAt: null },
    });
    const failedClip = makeClip({
      id: 'clip-failed',
      youtubeTitle: 'Broken Upload Clip',
      hookText: 'RETRY ME',
      tiktok: {
        enabled: true,
        status: 'failed',
        lastError: 'TikTok session expired',
        postedAt: null,
      },
    });

    const wrapper = await mountStudio([readyClip, failedClip]);

    expect(wrapper.findAll('article.studio-card')).toHaveLength(2);
    expect(wrapper.text()).toContain('TikTok session expired');

    const failedPill = wrapper.findAll('search button').find(btn => btn.text() === 'Failed');
    expect(failedPill).toBeDefined();
    await failedPill!.trigger('click');

    expect(wrapper.findAll('article.studio-card')).toHaveLength(1);
    expect(wrapper.find('article.studio-card h2').text()).toBe('Broken Upload Clip');

    const allPill = wrapper.findAll('search button').find(btn => btn.text() === 'All');
    await allPill!.trigger('click');
    expect(wrapper.findAll('article.studio-card')).toHaveLength(2);

    const searchInput = wrapper.get('#studio-search-input');
    await searchInput.setValue('alpha');
    expect(wrapper.findAll('article.studio-card')).toHaveLength(1);
    expect(wrapper.find('article.studio-card h2').text()).toBe('Alpha Growth Strategy');

    await searchInput.setValue('does-not-exist');
    expect(wrapper.findAll('article.studio-card')).toHaveLength(0);
    expect(wrapper.text()).toContain('No clips match the current filter.');

    const resetButton = wrapper.findAll('button').find(btn => btn.text() === 'Reset filters');
    expect(resetButton).toBeDefined();
    await resetButton!.trigger('click');
    expect(wrapper.findAll('article.studio-card')).toHaveLength(2);
  });

  it('sorts queue cards by highest viral score', async () => {
    const wrapper = await mountStudio([
      makeClip({ id: 'c1', youtubeTitle: 'Medium Clip', viralityScore: 72, createdAt: 1700000300 }),
      makeClip({ id: 'c2', youtubeTitle: 'Top Viral Clip', viralityScore: 98, createdAt: 1700000100 }),
      makeClip({ id: 'c3', youtubeTitle: 'Solid Clip', viralityScore: 85, createdAt: 1700000200 }),
    ]);

    await wrapper.get('#studio-sort-select').setValue('viral');

    const titles = wrapper.findAll('article.studio-card h2').map(el => el.text());
    expect(titles).toEqual(['Top Viral Clip', 'Solid Clip', 'Medium Clip']);
  });

  it('retries failed platforms and resets all failed clips via Tauri commands', async () => {
    const failedClip = makeClip({
      id: 'clip-failed',
      youtubeTitle: 'Failed Clip Title',
      youtube: { enabled: true, status: 'failed', lastError: 'Network timeout', postedAt: null },
    });

    const wrapper = await mountStudio([failedClip]);

    const retryBtn = wrapper.get('button[aria-label="Retry failed platforms for Failed Clip Title"]');
    await retryBtn.trigger('click');
    await flushPromises();

    expect(invokeMock).toHaveBeenCalledWith('publish_retry_failed', { id: 'clip-failed' });

    const resetAllBtn = wrapper.findAll('search button').find(btn => btn.text().includes('Reset failed'));
    expect(resetAllBtn).toBeDefined();
    await resetAllBtn!.trigger('click');
    await flushPromises();

    expect(invokeMock).toHaveBeenCalledWith('publish_reset_failed_all');
  });

  it('copies per-platform captions to clipboard and exports a publish pack', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const clip = makeClip({
      id: 'clip-export',
      youtubeTitle: 'Exportable Short',
      tiktokCaption: 'Drop a comment below! #fyp',
    });

    const wrapper = await mountStudio([clip]);

    const copyTikTokBtn = wrapper.get('button[aria-label="Copy TikTok caption for Exportable Short"]');
    await copyTikTokBtn.trigger('click');
    await flushPromises();

    expect(writeTextMock).toHaveBeenCalledWith('Drop a comment below! #fyp');

    const exportBtn = wrapper.get('button[aria-label="Export publish pack for Exportable Short"]');
    await exportBtn.trigger('click');
    await flushPromises();

    expect(invokeMock).toHaveBeenCalledWith('publish_export_pack', { id: 'clip-export' });
  });

  it('disconnects a connected platform account and updates auth status', async () => {
    const wrapper = await mountStudio([makeClip()]);

    const disconnectBtn = wrapper.get('button[aria-label="Disconnect YouTube Shorts"]');
    await disconnectBtn.trigger('click');
    await flushPromises();

    expect(invokeMock).toHaveBeenCalledWith('publish_disconnect_platform', { platform: 'youtube' });
    expect(wrapper.find('button[aria-label="Disconnect YouTube Shorts"]').exists()).toBe(false);
  });

  it('shows live character counters and saves parsed hashtags from the editor modal', async () => {
    const clip = makeClip({
      id: 'clip-edit',
      youtubeTitle: 'Short Title',
      hookText: 'STOP SCROLLING',
      hashtags: ['shorts', 'fyp'],
    });

    const wrapper = await mountStudio([clip]);

    await wrapper.get('button[aria-label="Edit metadata and schedule for Short Title"]').trigger('click');
    await flushPromises();

    expect(wrapper.get('#editor-hook-count').text()).toBe('14 / 45');
    expect(wrapper.get('#editor-yt-title-count').text()).toBe('11 / 100');
    expect((wrapper.get('#editor-hashtags').element as HTMLInputElement).value).toBe('#shorts #fyp');

    await wrapper.get('#editor-hook').setValue('THIS HOOK IS INTENTIONALLY LONGER THAN FORTY FIVE CHARACTERS');
    expect(wrapper.get('#editor-hook-count').text()).toContain('over recommended');

    await wrapper.get('#editor-hashtags').setValue('#growth, ai #SHORTS #growth');
    await wrapper.get('dialog form').trigger('submit');
    await flushPromises();

    expect(invokeMock).toHaveBeenCalledWith('publish_queue_update', expect.objectContaining({
      id: 'clip-edit',
      patch: expect.objectContaining({
        hashtags: ['growth', 'ai', 'SHORTS'],
      }),
    }));
  });
});
