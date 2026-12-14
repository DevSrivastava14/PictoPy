import { usePictoMutation } from '@/hooks/useQueryExtension';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { fetchAllImages } from '@/api/api-functions/images';
import { togglefav } from '@/api/api-functions/togglefav';
import { useDispatch } from 'react-redux';
import { setImageFavoriteStatus } from '@/features/imageSlice';
import { useQueryClient } from '@tanstack/react-query';

export const useToggleFav = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const toggleFavouriteMutation = usePictoMutation({
    mutationFn: (imageId: string) => togglefav(imageId),
    retry: false,
    autoInvalidateTags: ['images'],
    onSuccess: (data, imageId) => {
      dispatch(
        setImageFavoriteStatus({ imageId, isFavourite: data.isFavourite }),
      );
    },
    onError: (_error, imageId) => {
      void fetchAllImages()
        .then((response) => {
          if (!response.success) {
            throw new Error(
              response.message || 'Unable to reconcile image favourite status',
            );
          }
          queryClient.setQueryData(['images'], response);
          const image = response.data?.find((item) => item.id === imageId);
          if (typeof image?.isFavourite === 'boolean') {
            dispatch(
              setImageFavoriteStatus({
                imageId,
                isFavourite: image.isFavourite,
              }),
            );
          }
        })
        .catch((error: unknown) => {
          console.error('Failed to reconcile image favourite status:', error);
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
