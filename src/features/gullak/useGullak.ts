import { useQuery } from '@tanstack/react-query';
import { gullakApi } from '@/api/gullak';
import { qk } from '@/api/keys';

/** My Gullak from the server (bought?, request, savings, autopool). */
export const useGullak = (enabled = true) =>
  useQuery({ queryKey: qk.gullak, queryFn: ({ signal }) => gullakApi.get(signal), enabled });
