import Image from 'next/image'

export function BrainBrand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`flex items-center ${compact ? 'gap-0' : 'gap-3'}`}>
      <Image
        className="brain-sticker h-auto"
        src="/assets/brain-box-icon.png"
        alt=""
        width={compact ? 38 : 50}
        height={compact ? 47 : 62}
        priority
        unoptimized
      />
      {!compact && (
        <div>
          <div className="font-display text-[19px] font-extrabold leading-none tracking-[-0.04em] text-[#17204f]">
            Brain<span className="text-[#dc8589]">Box</span>
          </div>
          <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.22em] text-[#8e94aa]">
            training
          </div>
        </div>
      )}
    </div>
  )
}
