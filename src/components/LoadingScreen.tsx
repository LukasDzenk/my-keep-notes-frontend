export default function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-google-gray-200 border-t-google-yellow rounded-full animate-spin" />
        <span className="text-google-gray-600 font-roboto">Loading...</span>
      </div>
    </div>
  );
}

