import { imagesEndpoints } from '../apiEndpoints';
import { apiClient } from '../axiosConfig';
import { APIResponse } from '@/types/API';

export interface ToggleImageFavoriteResponse extends APIResponse {
  image_id: string;
  isFavourite: boolean;
}

export const togglefav = async (
  image_id: string,
): Promise<ToggleImageFavoriteResponse> => {
  const response = await apiClient.post<ToggleImageFavoriteResponse>(
    imagesEndpoints.setFavourite,
    { image_id },
  );
  return response.data;
};
