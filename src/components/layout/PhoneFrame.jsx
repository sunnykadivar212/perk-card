export function PhoneFrame({ children, embedded = false, className = '' }) {
  if (embedded) {
    return (
      <div
        className={`relative mx-auto w-full max-w-[390px] rounded-[42px] bg-[#0B0E0C] p-2.5 shadow-phone ring-1 ring-white/10 ${className}`}
      >
        <div className="relative flex h-[740px] w-full flex-col overflow-hidden rounded-[34px] bg-bg">
          <div className="pointer-events-none absolute left-1/2 top-2 z-30 h-5 w-24 -translate-x-1/2 rounded-full bg-black/85" />
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-bg md:flex md:items-center md:justify-center md:py-6 md:px-4">
      <div
        className={`relative mx-auto flex min-h-screen w-full flex-col bg-bg md:min-h-0 md:h-[780px] md:max-h-[90vh] md:max-w-[390px] md:rounded-[42px] md:bg-[#0B0E0C] md:p-2.5 md:shadow-phone md:ring-1 md:ring-white/10 ${className}`}
      >
        <div className="relative flex flex-1 flex-col overflow-hidden bg-bg md:rounded-[34px]">
          <div className="pointer-events-none hidden md:block absolute left-1/2 top-2 z-30 h-5 w-24 -translate-x-1/2 rounded-full bg-black/85" />
          {children}
        </div>
      </div>
    </div>
  );
}
