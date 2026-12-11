import React from "react";
import HeroSection from "./HeroSection";
import FeaturesSection from "./FeaturesSection";
import DiscoverSection from "./DiscoverSection";
import CallToActionSection from "./CallToActionSection";
import FooterSection from "./FooterSection";

const Landing = () => {
  return (
    <div>
      <HeroSection />
      <DiscoverSection />
      <FeaturesSection />
      <CallToActionSection />
      <FooterSection />
    </div>
  );
};

export default Landing;
