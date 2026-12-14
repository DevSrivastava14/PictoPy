import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { rootReducer } from '@/app/store';
import { setVideos } from '@/features/videoSlice';
import { Video } from '@/types/Media';
import { useToggleVideoFav } from '@/hooks/useToggleVideoFav';
import { fetchAllVideos, toggleVideoFav } from '@/api/api-functions/videos';

jest.mock('@/api/api-functions/videos', () => ({
  fetchAllVideos: jest.fn(),
  toggleVideoFav: jest.fn(),
}));

const mockToggleVideoFav = jest.mocked(toggleVideoFav);
const mockFetchAllVideos = jest.mocked(fetchAllVideos);

const video: Video = {
  id: 'video-1',
  path: '/videos/video.mp4',
  thumbnailPath: '/videos/video-thumb.jpg',
  folder_id: 'folder-1',
  isFavourite: false,
};

function setup() {
  const store = configureStore({ reducer: rootReducer });
  store.dispatch(setVideos([video]));
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  queryClient.setQueryData(['videos'], {
    success: true,
    data: [video],
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </Provider>
  );
  const hook = renderHook(() => useToggleVideoFav(), { wrapper });
  return { ...hook, store, queryClient };
}

describe('useToggleVideoFav', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not replay a committed toggle and reconciles from the backend', async () => {
    let backendIsFavourite = false;
    mockToggleVideoFav.mockImplementation(async () => {
      backendIsFavourite = true;
      throw new Error('response lost after database commit');
    });
    mockFetchAllVideos.mockImplementation(async () => ({
      success: true,
      data: [{ ...video, isFavourite: backendIsFavourite }],
    }));

    const { result, store, queryClient } = setup();

    act(() => result.current.toggleFavourite(video.id));

    await waitFor(() => {
      expect(store.getState().videos.videos[0].isFavourite).toBe(true);
    });

    expect(mockToggleVideoFav).toHaveBeenCalledTimes(1);
    expect(mockToggleVideoFav).toHaveBeenCalledWith(video.id);
    expect(mockFetchAllVideos).toHaveBeenCalledTimes(1);
    expect(
      queryClient.getQueryData<{ data: Video[] }>(['videos'])?.data[0]
        .isFavourite,
    ).toBe(true);
  });
});
