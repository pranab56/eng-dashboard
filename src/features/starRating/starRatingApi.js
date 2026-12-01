import { baseApi } from "../../utils/apiBaseQuery";

export const starRatingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStarRatingConfig: builder.query({
      query: () => ({
        url: "/star-rating",
        method: "GET",
      }),
      providesTags: ["starRating"],
    }),
    updateStarRatingConfig: builder.mutation({
      query: (data) => ({
        url: "/star-rating",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["starRating"],
    }),
  }),
});

export const {
  useGetStarRatingConfigQuery,
  useUpdateStarRatingConfigMutation,
} = starRatingApi;
