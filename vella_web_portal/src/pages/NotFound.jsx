export default function NotFound() {
  return (
    <div className="p-8 text-center min-h-[50vh] flex flex-col justify-center items-center">
      <h1 className="text-4xl font-black text-red-500">404</h1>
      <p className="mt-2 text-xl font-bold text-slate-800">Page Not Found</p>
      <p className="mt-1 text-slate-500">The page you are looking for doesn't exist.</p>
    </div>
  );
}