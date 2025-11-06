export const fetchArtworkData = async (currentPage: number) => {
  try {
    const res = await fetch(
      `https://api.artic.edu/api/v1/artworks?page=${currentPage}`
    );
    const data = await res.json();
    return data;
  } catch (error: unknown) {
    console.error("Error fetching artworks for bulk selection:", error);
  }
};
