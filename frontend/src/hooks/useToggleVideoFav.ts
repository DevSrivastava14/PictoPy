import { usePictoMutation } from '@/hooks/useQueryExtension';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { fetchAllVideos, toggleVideoFav } from '@/api/api-functions/videos';
import { useDispatch } from 'react-redux';
import { setVideoFavoriteStatus } from '@/features/videoSlice';
import { useQueryClient } from '@tanstack/react-query';

export const useToggleVideoFav = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const toggleFavouriteMutation = usePictoMutation({
    mutationFn: (videoId: string) => toggleVideoFav(videoId),
    retry: false,
    autoInvalidateTags: ['videos'],
    onSuccess: (data, videoId) => {
      dispatch(
        setVideoFavoriteStatus({ videoId, isFavourite: data.isFavourite }),
      );
    },
    onError: (_error, videoId) => {
      void fetchAllVideos()
        .then((response) => {
          if (!response.success) {
            throw new Error(
              response.message || 'Unable to reconcile video favourite status',
            );
          }
          queryClient.setQueryData(['videos'], response);
          const video = response.data?.find((item) => item.id === videoId);
          if (typeof video?.isFavourite === 'boolean') {
            dispatch(
              setVideoFavoriteStatus({
                videoId,
                isFavourite: video.isFavourite,
              }),
            );
          }
        })
        .catch((error: unknown) => {
          console.error('Failed to reconcile video favourite status:', error);
        });
    },
  });
  useMutationFeedback(toggleFavouriteMutation, {
    showLoading: false,
    showSuccess: false,
  });
  return {
    toggleFavourite: (id: string) => toggleFavouriteMutation.mutate(id),
    toggleFavouritePending: toggleFavouriteMutation.isPending,
  };
};
