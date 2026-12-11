import React from "react";

const Header = ({ title, subtitle }: HeaderProps) => {
  return (
    <div className="mb-7">
      <h1 className="text-3xl md:text-4xl tracking-tight font-semibold">{title}</h1>
      <p className="text-base text-gray-600 mt-2">{subtitle}</p>
    </div>
  );
};

export default Header;
