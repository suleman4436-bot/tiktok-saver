import Downloader from "./Downloader";

export default function Page() {
  return (
    <main className="wrap">
      <header className="brand">
        <div className="logo" aria-hidden="true">
          <span>▶</span>
        </div>
        <div>
          <h1>
            Tik<span className="pink">Save</span>
          </h1>
          <p className="tag">TikTok videos — bina watermark ke</p>
        </div>
      </header>
      <Downloader />
      <footer className="foot">
        Videos unke uploaders ki milkiyat hain. Sirf personal use ke liye download karein.
      </footer>
    </main>
  );
}
