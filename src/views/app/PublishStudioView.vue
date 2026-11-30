<template>
  <div class="studio-page flex flex-col min-h-full">
    <base-sub-nav>
      <template #title>
        <h1 class="text-lg font-semibold self-center">
          {{ t('studio.title') }}
        </h1>
      </template>
      <template #default>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="btn btn-sm btn-soft gap-1"
            @click="addLocalClip"
          >
            <plus-icon class="w-4 h-4" aria-hidden="true" />
            {{ t('studio.actions.addVideo') }}
          </button>
          <button
            type="button"
            class="btn btn-sm btn-soft gap-1"
            :disabled="publishStore.postedCount === 0"
            @click="clearPostedClips"
          >
            <trash-icon class="w-4 h-4" aria-hidden="true" />
            {{ t('studio.actions.clearPosted') }}
          </button>
        </div>
      </template>
    </base-sub-nav>

    <div class="studio-container flex flex-col gap-6 py-5 px-6">
      <!-- Platform Accounts & Drip Scheduler Control Bar -->
      <section class="grid gap-4 lg:grid-cols-2">
        <div class="bg-base-200 border border-base-300 rounded-box p-4 flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="font-semibold text-base">
                {{ t('studio.accounts.title') }}
              </h2>
              <p class="text-xs opacity-70">
                {{ t('studio.accounts.hint') }}
              </p>
            </div>
            <button
              type="button"
              class="btn btn-xs btn-ghost"
              @click="publishStore.refreshAuthStatus()"
            >
              {{ t('studio.accounts.refresh') }}
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div
              v-for="platform in platformDefs"
              :key="platform.id"
              class="bg-base-100 rounded-field p-3 border border-base-300 flex flex-col justify-between gap-2"
            >
              <div class="flex items-center justify-between gap-1">
                <span class="font-semibold text-sm">{{ t(platform.labelKey) }}</span>
                <span
                  class="badge badge-xs"
                  :class="isConnected(platform.id) ? 'badge-success' : 'badge-ghost'"
                >
                  {{ isConnected(platform.id) ? t('studio.accounts.connected') : t('studio.accounts.notConnected') }}
                </span>
              </div>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs grow"
                  :class="isConnected(platform.id) ? 'btn-soft' : 'btn-primary'"
                  :disabled="publishStore.connectingPlatform !== null"
                  @click="connectAccount(platform.id)"
                >
                  <span
                    v-if="publishStore.connectingPlatform === platform.id"
                    class="loading loading-spinner loading-xs"
                    aria-hidden="true"
                  />
                  {{ isConnected(platform.id) ? t('studio.accounts.reconnect') : t('studio.accounts.connect') }}
                </button>
                <button
                  v-if="isConnected(platform.id)"
                  type="button"
                  class="btn btn-xs btn-ghost text-error"
                  :disabled="publishStore.connectingPlatform !== null"
                  :aria-label="t('studio.accounts.disconnectFor', { platform: t(platform.labelKey) })"
                  @click="disconnectAccount(platform.id)"
                >
                  {{ t('studio.accounts.disconnect') }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-base-200 border border-base-300 rounded-box p-4 flex flex-col justify-between gap-3">
          <div>
            <h2 class="font-semibold text-base">
              {{ t('studio.scheduler.title') }}
            </h2>
            <p class="text-xs opacity-70">
              {{ t('studio.scheduler.hint') }}
            </p>
          </div>

          <div class="flex flex-wrap items-end gap-3">
            <div class="flex flex-col gap-1 grow min-w-40">
              <label for="drip-interval-select" class="text-xs font-semibold">
                {{ t('studio.scheduler.intervalLabel') }}
              </label>
              <select
                id="drip-interval-select"
                v-model.number="dripIntervalHours"
                class="select select-sm select-bordered w-full"
              >
                <option :value="2">
                  {{ t('studio.scheduler.everyHours', { n: 2 }) }}
                </option>
                <option :value="4">
                  {{ t('studio.scheduler.everyHours', { n: 4 }) }}
                </option>
                <option :value="6">
                  {{ t('studio.scheduler.everyHours', { n: 6 }) }}
                </option>
                <option :value="8">
                  {{ t('studio.scheduler.everyHours', { n: 8 }) }}
                </option>
                <option :value="12">
                  {{ t('studio.scheduler.everyHours', { n: 12 }) }}
                </option>
                <option :value="24">
                  {{ t('studio.scheduler.everyHours', { n: 24 }) }}
                </option>
              </select>
            </div>

            <button
              type="button"
              class="btn btn-sm btn-primary gap-1"
              :disabled="publishStore.pendingCount === 0"
              @click="autoScheduleAll"
            >
              <clock-icon class="w-4 h-4" aria-hidden="true" />
              {{ t('studio.scheduler.autoSchedule') }}
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-xs pt-1" aria-live="polite">
            <span class="badge badge-neutral">
              {{ t('studio.stats.total', { n: publishStore.items.length }) }}
            </span>
            <span class="badge badge-info badge-soft">
              {{ t('studio.stats.scheduled', { n: publishStore.scheduledCount }) }}
            </span>
            <span class="badge badge-success badge-soft">
              {{ t('studio.stats.posted', { n: publishStore.postedCount }) }}
            </span>
            <span v-if="publishStore.failedCount > 0" class="badge badge-error badge-soft">
              {{ t('studio.stats.failed', { n: publishStore.failedCount }) }}
            </span>
          </div>
        </div>
      </section>

      <!-- Queue Search, Status Filter Pills & Sort Toolbar -->
      <search
        v-if="publishStore.items.length > 0"
        class="bg-base-200 border border-base-300 rounded-box p-3 flex flex-wrap items-center gap-3"
      >
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="filter in statusFilterDefs"
            :key="filter.id"
            type="button"
            class="btn btn-xs"
            :class="activeFilter === filter.id ? 'btn-primary' : 'btn-ghost'"
            :aria-pressed="activeFilter === filter.id"
            @click="activeFilter = filter.id"
          >
            {{ t(filter.labelKey) }}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2 ms-auto grow sm:grow-0">
          <div class="relative grow sm:w-64">
            <label for="studio-search-input" class="sr-only">
              {{ t('studio.filters.searchLabel') }}
            </label>
            <input
              id="studio-search-input"
              v-model="searchQuery"
              name="studio-search"
              type="search"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              :placeholder="t('studio.filters.searchPlaceholder')"
              class="input input-sm input-bordered w-full"
            />
          </div>

          <div>
            <label for="studio-sort-select" class="sr-only">
              {{ t('studio.filters.sortLabel') }}
            </label>
            <select
              id="studio-sort-select"
              v-model="sortBy"
              name="studio-sort"
              class="select select-sm select-bordered"
            >
              <option value="newest">
                {{ t('studio.sort.newest') }}
              </option>
              <option value="viral">
                {{ t('studio.sort.viral') }}
              </option>
              <option value="scheduled">
                {{ t('studio.sort.scheduled') }}
              </option>
            </select>
          </div>

          <button
            v-if="publishStore.failedCount > 0"
            type="button"
            class="btn btn-xs btn-warning gap-1"
            @click="resetAllFailed"
          >
            <arrow-path-icon class="w-3.5 h-3.5" aria-hidden="true" />
            {{ t('studio.filters.resetFailedAll', { n: publishStore.failedCount }) }}
          </button>
        </div>
      </search>

      <!-- Empty Queue State -->
      <section
        v-if="!publishStore.isLoading && publishStore.items.length === 0"
        class="bg-base-200 border border-dashed border-base-300 rounded-box p-10 text-center flex flex-col items-center gap-3"
      >
        <rocket-launch-icon class="w-10 h-10 opacity-60" aria-hidden="true" />
        <h2 class="text-lg font-semibold">
          {{ t('studio.empty.title') }}
        </h2>
        <p class="text-sm opacity-75 max-w-lg">
          {{ t('studio.empty.subtitle') }}
        </p>
        <div class="flex flex-wrap justify-center gap-2 mt-2">
          <button type="button" class="btn btn-primary btn-sm" @click="addLocalClip">
            {{ t('studio.actions.addVideo') }}
          </button>
          <router-link :to="{ name: 'settings.downloads' }" class="btn btn-soft btn-sm">
            {{ t('studio.empty.configureFaceless') }}
          </router-link>
        </div>
      </section>

      <!-- Filtered Empty State -->
      <section
        v-else-if="!publishStore.isLoading && filteredItems.length === 0"
        class="bg-base-200 border border-dashed border-base-300 rounded-box p-8 text-center flex flex-col items-center gap-3"
      >
        <p class="text-sm opacity-80">
          {{ t('studio.filters.noMatches') }}
        </p>
        <button type="button" class="btn btn-soft btn-xs" @click="clearFilters">
          {{ t('studio.filters.clearFilters') }}
        </button>
      </section>

      <!-- Responsive Clip Queue Grid -->
      <section v-else class="studio-grid">
        <article
          v-for="item in filteredItems"
          :key="item.id"
          class="studio-card bg-base-200 border border-base-300 rounded-box overflow-clip flex flex-col"
        >
          <div class="studio-card-media relative bg-base-300">
            <img
              v-if="item.thumbnailPath"
              :src="toAssetUrl(item.thumbnailPath)"
              :alt="item.youtubeTitle"
              class="w-full h-full object-cover block"
            />
            <div
              v-else
              class="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20"
            >
              <film-icon class="w-10 h-10 opacity-50" aria-hidden="true" />
            </div>

            <span
              v-if="item.viralityScore !== null"
              class="badge badge-warning font-bold absolute top-2 right-2 shadow"
            >
              {{ t('studio.card.viralScore', { score: item.viralityScore }) }}
            </span>

            <div
              v-if="item.hookText"
              class="absolute bottom-2 inset-x-2 bg-base-100/90 backdrop-blur-xs rounded-field px-2.5 py-1 text-xs font-extrabold tracking-wide text-center truncate"
            >
              {{ item.hookText }}
            </div>
          </div>

          <div class="p-4 flex flex-col gap-3 grow min-w-0">
            <header class="flex flex-col gap-1 min-w-0">
              <h2 class="font-semibold text-sm leading-snug line-clamp-2" :title="item.youtubeTitle">
                {{ item.youtubeTitle }}
              </h2>
              <p v-if="item.scheduledAt" class="text-xs text-info flex items-center gap-1">
                <clock-icon class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {{ t('studio.card.scheduledFor', { time: formatEpoch(item.scheduledAt) }) }}
              </p>
              <p v-else class="text-xs opacity-65">
                {{ t('studio.card.unscheduled') }}
              </p>
            </header>

            <!-- Per-Platform Status Pills & Quick Copy/Post Actions -->
            <div class="flex flex-col gap-1.5">
              <div
                v-for="platform in platformDefs"
                :key="platform.id"
                class="flex flex-col gap-1 bg-base-100 rounded-field px-2.5 py-1.5 text-xs"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium">{{ t(platform.shortLabelKey) }}</span>
                  <div class="flex items-center gap-1 min-w-0">
                    <span
                      class="badge badge-xs"
                      :class="statusBadgeClass(item[platform.id].status)"
                    >
                      {{ t(`studio.status.${item[platform.id].status}`) }}
                    </span>
                    <button
                      type="button"
                      class="btn btn-xs btn-ghost px-1.5 min-h-6"
                      :aria-label="t('studio.actions.copyPlatformFor', { platform: t(platform.labelKey), title: item.youtubeTitle })"
                      @click="copyPlatformCaption(item, platform.id)"
                    >
                      <clipboard-document-icon class="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      v-if="item[platform.id].enabled && item[platform.id].status !== 'posted'"
                      type="button"
                      class="btn btn-xs btn-ghost px-1.5 min-h-6"
                      :disabled="publishStore.busyItemIds.has(item.id)"
                      :aria-label="t('studio.actions.postSinglePlatform', { platform: t(platform.labelKey), title: item.youtubeTitle })"
                      @click="publishSingle(item.id, platform.id)"
                    >
                      <paper-airplane-icon class="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p
                  v-if="item[platform.id].status === 'failed' && item[platform.id].lastError"
                  class="text-[11px] text-error leading-tight line-clamp-2"
                  :title="item[platform.id].lastError ?? ''"
                >
                  {{ item[platform.id].lastError }}
                </p>
              </div>
            </div>

            <footer class="mt-auto pt-2 border-t border-base-300 flex flex-wrap items-center gap-1.5">
              <button
                v-if="hasFailedPlatform(item)"
                type="button"
                class="btn btn-warning btn-xs grow min-h-8 gap-1"
                :disabled="publishStore.busyItemIds.has(item.id)"
                :aria-label="t('studio.actions.retryFailedFor', { title: item.youtubeTitle })"
                @click="retryFailedClip(item.id)"
              >
                <arrow-path-icon class="w-3.5 h-3.5" aria-hidden="true" />
                {{ t('studio.actions.retryFailed') }}
              </button>
              <button
                v-else
                type="button"
                class="btn btn-primary btn-xs grow min-h-8 gap-1"
                :disabled="publishStore.busyItemIds.has(item.id)"
                :aria-label="t('studio.actions.publishAllFor', { title: item.youtubeTitle })"
                @click="publishAll(item.id)"
              >
                <span
                  v-if="publishStore.busyItemIds.has(item.id)"
                  class="loading loading-spinner loading-xs"
                  aria-hidden="true"
                />
                <paper-airplane-icon v-else class="w-3.5 h-3.5" aria-hidden="true" />
                {{ t('studio.actions.publishNow') }}
              </button>
              <button
                type="button"
                class="btn btn-soft btn-xs min-h-8"
                :aria-label="t('studio.actions.editFor', { title: item.youtubeTitle })"
                @click="openEditor(item)"
              >
                {{ t('studio.actions.edit') }}
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-xs min-h-8"
                :aria-label="t('studio.actions.exportPackFor', { title: item.youtubeTitle })"
                @click="exportClipPack(item.id)"
              >
                <document-arrow-down-icon class="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-xs min-h-8"
                :aria-label="t('studio.actions.openFolderFor', { title: item.youtubeTitle })"
                @click="revealVideo(item.videoPath)"
              >
                <folder-icon class="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-xs text-error min-h-8"
                :aria-label="t('studio.actions.removeFor', { title: item.youtubeTitle })"
                @click="removeClip(item.id)"
              >
                <trash-icon class="w-4 h-4" aria-hidden="true" />
              </button>
            </footer>
          </div>
        </article>
      </section>
    </div>

    <!-- Native Modal Dialog for Editing Multi-Platform Metadata & Schedule -->
    <dialog
      ref="editorDialogRef"
      class="studio-dialog bg-base-100 text-base-content rounded-box border border-base-300 shadow-2xl p-0 w-full max-w-2xl"
      aria-labelledby="publish-editor-title"
      @close="onDialogClose"
    >
      <form v-if="editingItem" class="flex flex-col max-h-[85dvh]" @submit.prevent="saveEditor">
        <header class="px-6 py-4 border-b border-base-300 flex items-center justify-between gap-2">
          <h1 id="publish-editor-title" class="text-lg font-bold">
            {{ t('studio.editor.title') }}
          </h1>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="btn btn-xs btn-secondary gap-1"
              :disabled="isRegenerating"
              @click="regenerateWithAi"
            >
              <span v-if="isRegenerating" class="loading loading-spinner loading-xs" aria-hidden="true" />
              <sparkles-icon v-else class="w-3.5 h-3.5" aria-hidden="true" />
              {{ t('studio.editor.regenerateAi') }}
            </button>
            <button
              type="button"
              class="btn btn-xs btn-circle btn-ghost"
              :aria-label="t('studio.editor.close')"
              @click="closeEditor"
            >
              <x-mark-icon class="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div class="p-6 overflow-y-auto flex flex-col gap-4">
          <!-- Target Platforms -->
          <fieldset class="flex flex-wrap gap-4">
            <legend class="text-sm font-semibold mb-2">
              {{ t('studio.editor.platforms') }}
            </legend>
            <label class="label cursor-pointer gap-2">
              <input v-model="draft.youtubeEnabled" type="checkbox" class="checkbox checkbox-primary checkbox-sm" />
              <span class="label-text">{{ t('studio.platforms.youtube') }}</span>
            </label>
            <label class="label cursor-pointer gap-2">
              <input v-model="draft.tiktokEnabled" type="checkbox" class="checkbox checkbox-primary checkbox-sm" />
              <span class="label-text">{{ t('studio.platforms.tiktok') }}</span>
            </label>
            <label class="label cursor-pointer gap-2">
              <input v-model="draft.instagramEnabled" type="checkbox" class="checkbox checkbox-primary checkbox-sm" />
              <span class="label-text">{{ t('studio.platforms.instagram') }}</span>
            </label>
          </fieldset>

          <!-- 3-Second Viral Hook -->
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between gap-2">
              <label for="editor-hook" class="text-sm font-semibold">
                {{ t('studio.editor.hookLabel') }}
              </label>
              <span
                id="editor-hook-count"
                aria-live="off"
                class="text-xs tabular-nums"
                :class="counterClass(draft.hookText.length, PUBLISH_FIELD_LIMITS.hookText)"
              >
                {{ formatCounterText(draft.hookText.length, PUBLISH_FIELD_LIMITS.hookText) }}
              </span>
            </div>
            <input
              id="editor-hook"
              v-model="draft.hookText"
              name="hook-text"
              type="text"
              autofocus
              aria-describedby="editor-hook-count"
              class="input input-bordered w-full"
            />
          </div>

          <!-- YouTube Shorts -->
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between gap-2">
              <label for="editor-yt-title" class="text-sm font-semibold">
                {{ t('studio.editor.youtubeTitle') }}
              </label>
              <span
                id="editor-yt-title-count"
                aria-live="off"
                class="text-xs tabular-nums"
                :class="counterClass(draft.youtubeTitle.length, PUBLISH_FIELD_LIMITS.youtubeTitle)"
              >
                {{ formatCounterText(draft.youtubeTitle.length, PUBLISH_FIELD_LIMITS.youtubeTitle) }}
              </span>
            </div>
            <input
              id="editor-yt-title"
              v-model="draft.youtubeTitle"
              name="youtube-title"
              type="text"
              :maxlength="PUBLISH_FIELD_LIMITS.youtubeTitle"
              aria-describedby="editor-yt-title-count"
              class="input input-bordered w-full"
            />
          </div>

          <div class="flex flex-col gap-1">
            <label for="editor-yt-desc" class="text-sm font-semibold">
              {{ t('studio.editor.youtubeDescription') }}
            </label>
            <textarea
              id="editor-yt-desc"
              v-model="draft.youtubeDescription"
              name="youtube-description"
              rows="3"
              class="textarea textarea-bordered w-full"
            />
          </div>

          <!-- TikTok Caption -->
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between gap-2">
              <label for="editor-tt-caption" class="text-sm font-semibold">
                {{ t('studio.editor.tiktokCaption') }}
              </label>
              <span
                id="editor-tt-caption-count"
                aria-live="off"
                class="text-xs tabular-nums"
                :class="counterClass(draft.tiktokCaption.length, PUBLISH_FIELD_LIMITS.tiktokCaption)"
              >
                {{ formatCounterText(draft.tiktokCaption.length, PUBLISH_FIELD_LIMITS.tiktokCaption) }}
              </span>
            </div>
            <textarea
              id="editor-tt-caption"
              v-model="draft.tiktokCaption"
              name="tiktok-caption"
              rows="2"
              :maxlength="PUBLISH_FIELD_LIMITS.tiktokCaption"
              aria-describedby="editor-tt-caption-count"
              class="textarea textarea-bordered w-full"
            />
          </div>

          <!-- Instagram Reels Caption -->
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between gap-2">
              <label for="editor-ig-caption" class="text-sm font-semibold">
                {{ t('studio.editor.instagramCaption') }}
              </label>
              <span
                id="editor-ig-caption-count"
                aria-live="off"
                class="text-xs tabular-nums"
                :class="counterClass(draft.instagramCaption.length, PUBLISH_FIELD_LIMITS.instagramCaption)"
              >
                {{ formatCounterText(draft.instagramCaption.length, PUBLISH_FIELD_LIMITS.instagramCaption) }}
              </span>
            </div>
            <textarea
              id="editor-ig-caption"
              v-model="draft.instagramCaption"
              name="instagram-caption"
              rows="3"
              :maxlength="PUBLISH_FIELD_LIMITS.instagramCaption"
              aria-describedby="editor-ig-caption-count"
              class="textarea textarea-bordered w-full"
            />
          </div>

          <!-- Shared Hashtags -->
          <div class="flex flex-col gap-1">
            <label for="editor-hashtags" class="text-sm font-semibold">
              {{ t('studio.editor.hashtags') }}
            </label>
            <span id="editor-hashtags-hint" class="text-xs opacity-70">
              {{ t('studio.editor.hashtagsHint') }}
            </span>
            <input
              id="editor-hashtags"
              v-model="draft.hashtagsInput"
              name="hashtags"
              type="text"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              aria-describedby="editor-hashtags-hint"
              :placeholder="t('studio.editor.hashtagsPlaceholder')"
              class="input input-bordered w-full"
            />
          </div>

          <!-- Schedule Date/Time -->
          <div class="flex flex-col gap-1">
            <label for="editor-schedule" class="text-sm font-semibold">
              {{ t('studio.editor.scheduleAt') }}
            </label>
            <div class="flex items-center gap-2">
              <input
                id="editor-schedule"
                v-model="draft.scheduledLocal"
                type="datetime-local"
                class="input input-bordered grow"
              />
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                :disabled="!draft.scheduledLocal"
                @click="draft.scheduledLocal = ''"
              >
                {{ t('studio.editor.clearSchedule') }}
              </button>
            </div>
          </div>
        </div>

        <footer class="px-6 py-4 border-t border-base-300 flex justify-end gap-2">
          <button type="button" class="btn btn-ghost btn-sm" @click="closeEditor">
            {{ t('studio.editor.cancel') }}
          </button>
          <button type="submit" class="btn btn-primary btn-sm">
            {{ t('common.save') }}
          </button>
        </footer>
      </form>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { convertFileSrc } from '@tauri-apps/api/core';
import {
  ArrowPathIcon,
  ClipboardDocumentIcon,
  ClockIcon,
  DocumentArrowDownIcon,
  FilmIcon,
  FolderIcon,
  PaperAirplaneIcon,
  PlusIcon,
  RocketLaunchIcon,
  SparklesIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline';
import BaseSubNav from '../../components/base/BaseSubNav.vue';
import { usePublishStore } from '../../stores/publish.ts';
import { useSettingsStore } from '../../stores/settings.ts';
import { useToastStore } from '../../stores/toast.ts';
import { useDialog } from '../../composables/useDialog.ts';
import { useOpener } from '../../composables/useOpener.ts';
import {
  formatHashtagsInput,
  getCounterTone,
  parseHashtagsInput,
  PUBLISH_FIELD_LIMITS,
} from '../../helpers/publishFormat.ts';
import type { PlatformKind, PublishItem, PublishStatus } from '../../tauri/types/publish.ts';

type StatusFilter = 'all' | 'ready' | 'scheduled' | 'posted' | 'failed';
type SortOption = 'newest' | 'viral' | 'scheduled';

const { t } = useI18n();
const publishStore = usePublishStore();
const settingsStore = useSettingsStore();
const toastStore = useToastStore();
const { openPathDialog } = useDialog();
const { revealPath } = useOpener();

const dripIntervalHours = ref<number>(
  settingsStore.settings.output.video.uniqueness.dripIntervalHours || 4,
);
const activeFilter = ref<StatusFilter>('all');
const searchQuery = ref('');
const sortBy = ref<SortOption>('newest');

const platformDefs: { id: PlatformKind; labelKey: string; shortLabelKey: string }[] = [
  { id: 'youtube', labelKey: 'studio.platforms.youtube', shortLabelKey: 'studio.platforms.youtubeShort' },
  { id: 'tiktok', labelKey: 'studio.platforms.tiktok', shortLabelKey: 'studio.platforms.tiktok' },
  { id: 'instagram', labelKey: 'studio.platforms.instagram', shortLabelKey: 'studio.platforms.instagramShort' },
];

const statusFilterDefs: { id: StatusFilter; labelKey: string }[] = [
  { id: 'all', labelKey: 'studio.filters.all' },
  { id: 'ready', labelKey: 'studio.filters.ready' },
  { id: 'scheduled', labelKey: 'studio.filters.scheduled' },
  { id: 'posted', labelKey: 'studio.filters.posted' },
  { id: 'failed', labelKey: 'studio.filters.failed' },
];

const editorDialogRef = ref<HTMLDialogElement | null>(null);
const editingItem = ref<PublishItem | null>(null);
const isRegenerating = ref(false);

const draft = reactive({
  hookText: '',
  youtubeTitle: '',
  youtubeDescription: '',
  tiktokCaption: '',
  instagramCaption: '',
  hashtagsInput: '',
  scheduledLocal: '',
  youtubeEnabled: true,
  tiktokEnabled: true,
  instagramEnabled: true,
});

onMounted(() => {
  void publishStore.refresh();
});

function getPlatformStates(item: PublishItem) {
  return [item.youtube, item.tiktok, item.instagram];
}

function hasFailedPlatform(item: PublishItem): boolean {
  return getPlatformStates(item).some(s => s.enabled && s.status === 'failed');
}

function matchesStatusFilter(item: PublishItem, filter: StatusFilter): boolean {
  const states = getPlatformStates(item);
  switch (filter) {
    case 'ready':
      return states.some(s => s.enabled && s.status === 'pending');
    case 'scheduled':
      return item.scheduledAt !== null || states.some(s => s.enabled && s.status === 'scheduled');
    case 'posted':
      return states.some(s => s.status === 'posted');
    case 'failed':
      return hasFailedPlatform(item);
    default:
      return true;
  }
}

function matchesSearchQuery(item: PublishItem, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    item.sourceTitle,
    item.hookText,
    item.youtubeTitle,
    item.tiktokCaption,
    item.instagramCaption,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(needle);
}

function compareQueueItems(a: PublishItem, b: PublishItem, sort: SortOption): number {
  if (sort === 'viral') {
    return (b.viralityScore ?? -1) - (a.viralityScore ?? -1);
  }
  if (sort === 'scheduled') {
    const aSched = a.scheduledAt ?? Number.MAX_SAFE_INTEGER;
    const bSched = b.scheduledAt ?? Number.MAX_SAFE_INTEGER;
    return aSched - bSched;
  }
  return b.createdAt - a.createdAt;
}

const filteredItems = computed(() =>
  publishStore.items
    .filter(item => matchesStatusFilter(item, activeFilter.value) && matchesSearchQuery(item, searchQuery.value))
    .slice()
    .sort((a, b) => compareQueueItems(a, b, sortBy.value)),
);

function clearFilters() {
  activeFilter.value = 'all';
  searchQuery.value = '';
}

function isConnected(platform: PlatformKind): boolean {
  if (platform === 'youtube') return publishStore.authStatus.youtubeConnected;
  if (platform === 'tiktok') return publishStore.authStatus.tiktokConnected;
  return publishStore.authStatus.instagramConnected;
}

function toAssetUrl(filePath: string): string {
  try {
    return convertFileSrc(filePath);
  } catch {
    return filePath;
  }
}

function statusBadgeClass(status: PublishStatus): string {
  switch (status) {
    case 'posted':
      return 'badge-success';
    case 'posting':
      return 'badge-warning';
    case 'scheduled':
      return 'badge-info';
    case 'failed':
      return 'badge-error';
    case 'skipped':
      return 'badge-ghost opacity-50';
    default:
      return 'badge-neutral';
  }
}

function formatEpoch(epochSecs: number): string {
  return new Date(epochSecs * 1000).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function epochToLocalInput(epochSecs: number | null): string {
  if (!epochSecs) return '';
  const d = new Date(epochSecs * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function buildPlatformCopyText(item: PublishItem, platform: PlatformKind): string {
  if (platform === 'youtube') {
    return `${item.youtubeTitle}\n\n${item.youtubeDescription}`.trim();
  }
  if (platform === 'tiktok') {
    return item.tiktokCaption;
  }
  return item.instagramCaption;
}

async function copyPlatformCaption(item: PublishItem, platform: PlatformKind) {
  const text = buildPlatformCopyText(item, platform);
  const labelKey = platformDefs.find(p => p.id === platform)?.labelKey ?? 'studio.platforms.youtube';
  try {
    await navigator.clipboard.writeText(text);
    toastStore.showToast(
      t('studio.toasts.copied', { platform: t(labelKey) }),
      { style: 'success' },
    );
  } catch (err) {
    toastStore.showToast(String(err), { style: 'error' });
  }
}

async function exportClipPack(id: string) {
  try {
    const exportedPath = await publishStore.exportPublishPack(id);
    toastStore.showToast(t('studio.toasts.exported'), { style: 'success' });
    await revealPath(exportedPath);
  } catch (err) {
    toastStore.showToast(String(err), { style: 'error' });
  }
}

async function retryFailedClip(id: string) {
  try {
    await publishStore.retryFailed(id);
    toastStore.showToast(t('studio.toasts.retried'), { style: 'success' });
  } catch (err) {
    toastStore.showToast(String(err), { style: 'error' });
  }
}

async function resetAllFailed() {
  const count = await publishStore.resetFailedAll();
  toastStore.showToast(t('studio.toasts.resetFailed', { n: count }), { style: 'info' });
}

async function addLocalClip() {
  const selected = await openPathDialog(false, false, [
    { name: 'Video', extensions: ['mp4', 'mov', 'mkv', 'webm'] },
  ]);
  if (typeof selected !== 'string') return;
  try {
    await publishStore.addLocalVideo(selected);
    toastStore.showToast(t('studio.toasts.added'), { style: 'success' });
  } catch (err) {
    toastStore.showToast(String(err), { style: 'error' });
  }
}

async function clearPostedClips() {
  const removed = await publishStore.clearPosted();
  toastStore.showToast(t('studio.toasts.clearedPosted', { n: removed }), { style: 'info' });
}

async function autoScheduleAll() {
  await publishStore.autoSchedulePending(dripIntervalHours.value);
  toastStore.showToast(
    t('studio.toasts.scheduled', { hours: dripIntervalHours.value }),
    { style: 'success' },
  );
}

async function connectAccount(platform: PlatformKind) {
  toastStore.showToast(t('studio.toasts.openingLogin'), { style: 'info' });
  try {
    await publishStore.connectPlatform(platform);
    toastStore.showToast(t('studio.toasts.connected'), { style: 'success' });
  } catch (err) {
    toastStore.showToast(String(err), { style: 'error' });
  }
}

async function disconnectAccount(platform: PlatformKind) {
  const labelKey = platformDefs.find(p => p.id === platform)?.labelKey ?? 'studio.platforms.youtube';
  try {
    await publishStore.disconnectPlatform(platform);
    toastStore.showToast(
      t('studio.toasts.disconnected', { platform: t(labelKey) }),
      { style: 'info' },
    );
  } catch (err) {
    toastStore.showToast(String(err), { style: 'error' });
  }
}

async function publishAll(id: string) {
  try {
    await publishStore.publishNow(id);
    toastStore.showToast(t('studio.toasts.published'), { style: 'success' });
  } catch (err) {
    toastStore.showToast(String(err), { style: 'error' });
  }
}

async function publishSingle(id: string, platform: PlatformKind) {
  try {
    await publishStore.publishNow(id, platform);
    toastStore.showToast(t('studio.toasts.published'), { style: 'success' });
  } catch (err) {
    toastStore.showToast(String(err), { style: 'error' });
  }
}

async function revealVideo(videoPath: string) {
  await revealPath(videoPath);
}

async function removeClip(id: string) {
  await publishStore.removeItem(id);
}

function counterClass(length: number, limit: number): string {
  const tone = getCounterTone(length, limit);
  if (tone === 'over') return 'text-error font-semibold';
  if (tone === 'near') return 'text-warning font-medium';
  return 'opacity-65';
}

function formatCounterText(length: number, limit: number): string {
  if (length > limit) {
    return t('studio.editor.charCountOver', { current: length, max: limit });
  }
  return t('studio.editor.charCount', { current: length, max: limit });
}

function openEditor(item: PublishItem) {
  editingItem.value = item;
  draft.hookText = item.hookText;
  draft.youtubeTitle = item.youtubeTitle;
  draft.youtubeDescription = item.youtubeDescription;
  draft.tiktokCaption = item.tiktokCaption;
  draft.instagramCaption = item.instagramCaption;
  draft.hashtagsInput = formatHashtagsInput(item.hashtags);
  draft.scheduledLocal = epochToLocalInput(item.scheduledAt);
  draft.youtubeEnabled = item.youtube.enabled;
  draft.tiktokEnabled = item.tiktok.enabled;
  draft.instagramEnabled = item.instagram.enabled;
  editorDialogRef.value?.showModal?.();
}

function closeEditor() {
  editorDialogRef.value?.close?.();
}

function onDialogClose() {
  if (editorDialogRef.value) {
    editorDialogRef.value.returnValue = '';
  }
  editingItem.value = null;
}

async function saveEditor() {
  if (!editingItem.value) return;
  const scheduledAt = draft.scheduledLocal
    ? Math.floor(new Date(draft.scheduledLocal).getTime() / 1000)
    : null;
  await publishStore.updateItem(editingItem.value.id, {
    hookText: draft.hookText,
    youtubeTitle: draft.youtubeTitle,
    youtubeDescription: draft.youtubeDescription,
    tiktokCaption: draft.tiktokCaption,
    instagramCaption: draft.instagramCaption,
    hashtags: parseHashtagsInput(draft.hashtagsInput),
    scheduledAt,
    youtubeEnabled: draft.youtubeEnabled,
    tiktokEnabled: draft.tiktokEnabled,
    instagramEnabled: draft.instagramEnabled,
  });
  toastStore.showToast(t('studio.toasts.updated'), { style: 'success' });
  closeEditor();
}

async function regenerateWithAi() {
  if (!editingItem.value) return;
  isRegenerating.value = true;
  try {
    const updated = await publishStore.regenerateMetadata(editingItem.value.id);
    draft.hookText = updated.hookText;
    draft.youtubeTitle = updated.youtubeTitle;
    draft.youtubeDescription = updated.youtubeDescription;
    draft.tiktokCaption = updated.tiktokCaption;
    draft.instagramCaption = updated.instagramCaption;
    draft.hashtagsInput = formatHashtagsInput(updated.hashtags);
    toastStore.showToast(t('studio.toasts.regenerated'), { style: 'success' });
  } catch (err) {
    toastStore.showToast(String(err), { style: 'error' });
  } finally {
    isRegenerating.value = false;
  }
}
</script>

<style scoped>
.studio-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1.25rem;
}

.studio-card {
  container-type: inline-size;
  min-inline-size: 0;
}

.studio-card-media {
  aspect-ratio: 16 / 9;
  inline-size: 100%;
}

.studio-dialog[open] {
  margin: auto;
}

.studio-dialog:modal {
  overscroll-behavior: contain;
}

.studio-dialog::backdrop {
  background: color-mix(in oklab, black 60%, transparent);
  overflow: hidden;
  overscroll-behavior: contain;
}
</style>
