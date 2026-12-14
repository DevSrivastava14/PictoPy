import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { rootReducer } from '@/app/store';
import { setImages } from '@/features/imageSlice';
import { Image } from '@/types/Media';
import { useToggleFav } from '@/hooks/useToggleFav';
import { fetchAllImages } from '@/api/api-functions/images';
import { togglefav } from '@/api/api-functions/togglefav';

jest.mock('@/api/api-functions/togglefav', () => ({
  togglefav: jest.fn(),
}));

jest.mock('@/api/api-functions/images', () => ({
  fetchAllImages: jest.fn(),
}));

const mockTogglefav = jest.mocked(togglefav);
const mockFetchAllImages = jest.mocked(fetchAllImages);

const image: Image = {
  id: 'image-1',
  path: '/photos/image.jpg',
  thumbnailPath: '/photos/image-thumb.jpg',
  folder_id: 'folder-1',
  isTagged: false,
  isFavourite: false,
};

function setup() {
  const store = configureStore({ reducer: rootReducer });
  store.dispatch(setImages([image]));
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  queryClient.setQueryData(['images'], {
    success: true,
    data: [image],
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </Provider>
  );
  const hook = renderHook(() => useToggleFav(), { wrapper });
  return { ...hook, store, queryClient };
}

describe('useToggleFav', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not replay a committed toggle and reconciles from the backend', async () => {
    let backendIsFavourite = false;
    mockTogglefav.mockImplementation(async () => {
      backendIsFavourite = true;
      throw new Error('response lost after database commit');
    });
    mockFetchAllImages.mockImplementation(async () => ({
      success: true,
      data: [{ ...image, isFavourite: backendIsFavourite }],
    }));

    const { result, store, queryClient } = setup();

    act(() => result.current.toggleFavourite(image.id));

    await waitFor(() => {
      expect(store.getState().images.images[0].isFavourite).toBe(true);
    });

    expect(mockTogglefav).toHaveBeenCalledTimes(1);
    expect(mockTogglefav).toHaveBeenCalledWith(image.id);
    expect(mockFetchAllImages).toHaveBeenCalledTimes(1);
    expect(
      queryClient.getQueryData<{ data: Image[] }>(['images'])?.data[0]
        .isFavourite,
    ).toBe(true);
  });
});
