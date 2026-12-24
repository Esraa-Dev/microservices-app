
import axiosInstance from '@/utils/axiosInstance';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const fetchAdmin = async () => {
  const response = await axiosInstance.get('/api/logged-in-admin');

  return response.data.user;
};

export const useAdmin = () => {
  const router = useRouter();

  const {
    data: admin,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['admin'],
    queryFn: fetchAdmin,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  useEffect(() => {
    if (!isLoading && !admin) {
      router.push('/');
    }
  }, [isLoading, admin, router]);

  return {
    admin,
    isLoading,
    isError,
    isFetching,
    refetch,
  };
};
