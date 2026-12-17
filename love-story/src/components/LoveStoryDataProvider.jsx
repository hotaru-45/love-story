import { useCallback, useEffect, useMemo, useState } from 'react'
import { CloudOff, Heart, RotateCcw } from 'lucide-react'
import { LoveStoryDataContext } from '../hooks/loveStoryDataContext'
import {
  fetchLoveStoryPage,
  fileUrl,
  audioUrl,
  uploadImage as uploadImageRequest,
  createStoryChapter,
  updateStoryChapter,
  deleteStoryChapter,
  createGalleryPhoto as createGalleryPhotoRequest,
  updateGalleryPhoto as updateGalleryPhotoRequest,
  deleteGalleryPhoto as deleteGalleryPhotoRequest,
  createChatMessage as createChatMessageRequest,
  updateChatMessage as updateChatMessageRequest,
  deleteChatMessage as deleteChatMessageRequest,
  updateLoveStorySettings,
} from '../utils/loveStoryApi'

function mapStory(s) {
  return {
    id: s._id,
    date: s.date,
    title: s.title,
    content: s.content,
    hiddenThought: s.hidden_thought,
    mood: s.mood,
    image: fileUrl(s.FILE_IMAGE),
    hasVoiceNote: s.has_voice_note,
    voiceUrl: audioUrl(s.FILE_VOICE),
    placeName: s.place_name || '',
    lat: s.lat ?? null,
    lng: s.lng ?? null,
    locked: s.locked,
    sortOrder: s.sort_order,
  }
}

function mapGalleryPhoto(p) {
  return { id: p._id, src: fileUrl(p.FILE_SRC), caption: p.caption, sortOrder: p.sort_order }
}

function mapChatMessage(m) {
  return { id: m._id, sender: m.sender, text: m.text, time: m.time, storyId: m.story_id || null, sortOrder: m.sort_order }
}

function mapSettings(s) {
  return {
    coupleInfo: {
      person1: s?.couple_person1 || '',
      person2: s?.couple_person2 || '',
      startDate: s?.start_date || '',
      tagline: s?.tagline || [],
    },
    heroBackground: fileUrl(s?.FILE_HERO_BACKGROUND),
    finalBackground: fileUrl(s?.FILE_FINAL_BACKGROUND),
    loveQuotes: s?.love_quotes || [],
    finalLetter: {
      intro: s?.final_letter_intro || [],
      title: s?.final_letter_title || '',
      paragraphs: s?.final_letter_paragraphs || [],
      signature: s?.final_letter_signature || '',
    },
    footerInfo: { madeBy: s?.footer_made_by || '' },
    musicSrc: s?.music_src || '',
    trackTitle: s?.track_title || '',
    secretCode: (s?.secret_code || '').trim().toLowerCase(),
    anniversaryPassword: s?.anniversary_password || '',
  }
}

export default function LoveStoryDataProvider({ children }) {
  const [page, setPage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchLoveStoryPage()
      setPage(data)
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu')
    } finally {
      setLoading(false)
    }
  }, [])

  // Lần tải đầu: state khởi tạo đã là loading=true/error=null, nên chỉ set
  // state trong callback của promise (không set đồng bộ trong effect).
  useEffect(() => {
    let cancelled = false
    fetchLoveStoryPage()
      .then((data) => {
        if (!cancelled) setPage(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Không thể tải dữ liệu')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Mutation trả sẵn document đầy đủ (xem STORY_CHAPTER_FIELDS/GALLERY_PHOTO_FIELDS/
  // CHAT_MESSAGE_FIELDS trong loveStoryApi.js) — patch thẳng vào state cục bộ thay vì
  // gọi lại toàn bộ LoveStory_page sau mỗi lần thêm/sửa/xoá.
  const patchList = useCallback((key, updater) => {
    setPage((prev) => ({
      ...prev,
      [key]: updater(prev?.[key] || []).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    }))
  }, [])

  const stories = useMemo(() => (page?.stories || []).map(mapStory), [page])
  const galleryPhotos = useMemo(() => (page?.gallery || []).map(mapGalleryPhoto), [page])
  const chatMessages = useMemo(() => (page?.chat || []).map(mapChatMessage), [page])
  const settings = useMemo(() => mapSettings(page?.settings), [page])
  const lockedChapterId = useMemo(() => stories.find((s) => s.locked)?.id ?? null, [stories])

  const value = useMemo(
    () => ({
      loading,
      error,
      refetch: load,

      stories,
      galleryPhotos,
      chatMessages,
      lockedChapterId,
      ...settings,

      uploadImage: uploadImageRequest,

      createStory: async (input) => {
        const created = await createStoryChapter(input)
        patchList('stories', (list) => [...list, created])
      },
      updateStory: async (id, input) => {
        const updated = await updateStoryChapter({ _id: id, ...input })
        patchList('stories', (list) => list.map((s) => (s._id === id ? updated : s)))
      },
      // Chương do nơi khác tạo sẵn (vd. hoàn thành điều muốn làm) → chèn thẳng vào danh sách.
      addStoryLocal: (rawChapter) => {
        if (!rawChapter?._id) return
        patchList('stories', (list) => [...list.filter((s) => s._id !== rawChapter._id), rawChapter])
      },
      deleteStory: async (id) => {
        await deleteStoryChapter(id)
        patchList('stories', (list) => list.filter((s) => s._id !== id))
      },

      createGalleryPhoto: async (input) => {
        const created = await createGalleryPhotoRequest(input)
        patchList('gallery', (list) => [...list, created])
      },
      updateGalleryPhoto: async (id, input) => {
        const updated = await updateGalleryPhotoRequest({ _id: id, ...input })
        patchList('gallery', (list) => list.map((p) => (p._id === id ? updated : p)))
      },
      deleteGalleryPhoto: async (id) => {
        await deleteGalleryPhotoRequest(id)
        patchList('gallery', (list) => list.filter((p) => p._id !== id))
      },

      createChatMessage: async (input) => {
        const created = await createChatMessageRequest(input)
        patchList('chat', (list) => [...list, created])
      },
      updateChatMessage: async (id, input) => {
        const updated = await updateChatMessageRequest({ _id: id, ...input })
        patchList('chat', (list) => list.map((m) => (m._id === id ? updated : m)))
      },
      deleteChatMessage: async (id) => {
        await deleteChatMessageRequest(id)
        patchList('chat', (list) => list.filter((m) => m._id !== id))
      },

      updateSettings: async (input) => {
        const updated = await updateLoveStorySettings(input)
        setPage((prev) => ({ ...prev, settings: updated }))
      },
    }),
    [loading, error, load, patchList, stories, galleryPhotos, chatMessages, lockedChapterId, settings],
  )

  if (loading && !page) {
    return (
      <div
        role="status"
        className="flex min-h-svh w-full items-center justify-center bg-night px-6 text-blush"
      >
        <div className="flex flex-col items-center gap-5">
          <Heart className="h-8 w-8 animate-pulse text-rose-400" fill="currentColor" aria-hidden="true" />
          <p className="font-display text-xl italic text-mist">Đang mở lại kỷ niệm của hai người…</p>
          <p className="max-w-xs text-center text-xs text-dusk">
            Lần đầu có thể mất vài chục giây vì máy chủ đang thức dậy.
          </p>
        </div>
      </div>
    )
  }

  if (error && !page) {
    return (
      <div role="alert" className="flex min-h-svh w-full items-center justify-center bg-night px-6 text-center text-blush">
        <div className="flex max-w-sm flex-col items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/10 text-rose-300">
            <CloudOff className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="font-display text-3xl">Chưa kết nối được</h1>
          <p className="text-sm leading-relaxed text-mist">
            Máy chủ đang bận hoặc mất kết nối. Thử lại sau giây lát nhé.
          </p>
          <p className="break-all rounded-xl bg-white/5 px-3 py-2 font-mono text-xs text-dusk">{error}</p>
          <button type="button" onClick={load} className="btn-primary mt-2">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Thử lại
          </button>
        </div>
      </div>
    )
  }

  return <LoveStoryDataContext.Provider value={value}>{children}</LoveStoryDataContext.Provider>
}
