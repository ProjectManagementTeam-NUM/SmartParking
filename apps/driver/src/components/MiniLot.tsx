function Car({ left }: { left: number }) {
  return (
    <div className="absolute top-2 h-[19px] w-3.5 transform-3d" style={{ left }}>
      <div className="absolute top-[-7px] left-0 h-[7px] w-3.5 origin-[50%_100%] bg-[#c53030] transform-[rotateX(-90deg)]" />
      <div className="absolute top-3 left-0 h-[7px] w-3.5 origin-[50%_100%] bg-[#c53030] transform-[rotateX(-90deg)]" />
      <div className="absolute top-0 left-0 h-[19px] w-[7px] origin-[0%_50%] bg-[#a82020] transform-[rotateY(-90deg)]" />
      <div className="absolute top-0 left-3.5 h-[19px] w-[7px] origin-[0%_50%] bg-[#a82020] transform-[rotateY(-90deg)]" />
      <div className="absolute top-0 left-0 h-[19px] w-3.5 rounded-[3px] bg-[#e04a4a] transform-[translateZ(7px)]" />
    </div>
  );
}

/** Decorative isometric lot for the recommendation card. */
export function MiniLot() {
  return (
    <div aria-hidden="true" className="relative h-24 w-28 shrink-0 transform-3d">
      <div className="absolute top-[18px] left-3.5 h-[62px] w-[84px] transform-3d transform-[rotateX(55deg)_rotateZ(-40deg)]">
        <div className="absolute inset-0 rounded-[6px] bg-navy-700" />
        {[4, 30, 56].map((left) => (
          <div
            key={left}
            className="absolute top-1 h-[26px] w-6 rounded-[2px] bg-navy-600"
            style={{ left }}
          />
        ))}
        <Car left={34} />
        <Car left={60} />
        <div className="absolute top-2.5 left-[9px] size-3.5 rounded-[3px] bg-blue-600" />
      </div>
    </div>
  );
}
