"use client";

import React, { useState, useEffect, useRef } from 'react';
import navbarStyles from './styles/navbar.module.css';
import heroStyles from './styles/hero.module.css';
import sectionStyles from './styles/sections.module.css';
import './styles/global.css';
import './styles/animations.css';
import Image from 'next/image';

interface CardProps {
  icon: string;
  title: string;
  description: string;
  gradient?: string;
  color?: string;
}

interface DestinationCardProps {
  icon: string;
  title: string;
  color: string;
}

const LandingPage: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [navOpen, setNavOpen] = useState<boolean>(false);
  
  const navRef = useRef<HTMLDivElement | null>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setNavOpen(false);
      }
    }
    if (navOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [navOpen]);

  const handleNavToggle = () => setNavOpen((open) => !open);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    // Intersection Observer for animations
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisibleSections(prev => new Set([...prev, entry.target.id]));
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -100px 0px' }
    );

    const sections = document.querySelectorAll('.fade-in');
    sections.forEach(section => observer.observe(section));

    window.addEventListener('scroll', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      observer.disconnect();
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Components
  const ServiceCard: React.FC<CardProps> = ({ icon, title, description, gradient }) => {
    return (
      <div 
        className={sectionStyles.serviceCard}
        style={{ '--gradient': gradient } as React.CSSProperties}
      >
        <div className={sectionStyles.serviceIcon}>{icon}</div>
        <h3>{title}</h3>
        <p>{description}</p>
        <div className={sectionStyles.cardGlow}></div>
      </div>
    );
  };

  const BenefitCard: React.FC<CardProps> = ({ icon, title, description, color }) => {
    return (
      <div 
        className={sectionStyles.benefitCard}
        style={{ '--accent-color': color } as React.CSSProperties}
      >
        <div className={sectionStyles.serviceIcon}>{icon}</div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    );
  };

  const TrainingCard: React.FC<CardProps> = ({ icon, title, description, gradient }) => {
    return (
      <div 
        className={sectionStyles.trainingCard}
        style={{ '--gradient': gradient } as React.CSSProperties}
      >
        <div className={sectionStyles.serviceIcon}>{icon}</div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    );
  };

  const DestinationCard: React.FC<DestinationCardProps> = ({ icon, title, color }) => {
    return (
      <div 
        className={sectionStyles.destinationCard}
        style={{ '--country-color': color } as React.CSSProperties}
      >
        <div className={sectionStyles.serviceIcon}>{icon}</div>
        <h3>{title}</h3>
      </div>
    );
  };

  const ContactCard: React.FC<CardProps> = ({ icon, title, description, gradient }) => {
    return (
      <div 
        className={sectionStyles.contactCard}
        style={{ '--gradient': gradient } as React.CSSProperties}
      >
        <div className={sectionStyles.serviceIcon}>{icon}</div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    );
  };

  return (
    <>
      {/* Navigation */}
      <nav className={`${navbarStyles.navbar} ${isScrolled ? navbarStyles.scrolled : ''}`} ref={navRef}>
        <div className={navbarStyles.navContainer}>
          <div className={navbarStyles.logo} onClick={() => scrollToSection('home')}>
            <Image 
              src="/edu-logo.svg.png" 
              alt="Edu Logo" 
              width={0}
              height={0}
              sizes="100vw"
              className={navbarStyles.logoImage}
            />
          </div>
          {navOpen && <div className={navbarStyles.mobileNavBackdrop} onClick={() => setNavOpen(false)} />}
          <ul className={`${navbarStyles.navLinks} ${navOpen ? navbarStyles.open : ''}`}>
            <li>
              <span className={navbarStyles.navLink} onClick={() => {scrollToSection('home'); setNavOpen(false);}}>
                Home
              </span>
            </li>
            <li>
              <span className={navbarStyles.navLink} onClick={() => {scrollToSection('services'); setNavOpen(false);}}>
                Services
              </span>
            </li>
            <li>
              <span className={navbarStyles.navLink} onClick={() => {scrollToSection('benefits'); setNavOpen(false);}}>
                Benefits
              </span>
            </li>
            <li>
              <span className={navbarStyles.navLink} onClick={() => {scrollToSection('training'); setNavOpen(false);}}>
                Training
              </span>
            </li>
            <li>
              <span className={navbarStyles.navLink} onClick={() => {scrollToSection('destinations'); setNavOpen(false);}}>
                Destinations
              </span>
            </li>
            <li>
              <span className={navbarStyles.navLink} onClick={() => {scrollToSection('contact'); setNavOpen(false);}}>
                Contact
              </span>
            </li>
          </ul>
          <div className={navbarStyles.hamburger} onClick={handleNavToggle}>
            <span className={`${navbarStyles.bar} ${navOpen ? navbarStyles.open : ''}`}></span>
            <span className={`${navbarStyles.bar} ${navOpen ? navbarStyles.open : ''}`}></span>
            <span className={`${navbarStyles.bar} ${navOpen ? navbarStyles.open : ''}`}></span>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="home" className={heroStyles.hero}>
        <div className={heroStyles.heroBackground}>
        </div>
        
        <div className={heroStyles.heroContent}>
          <h1>Welcome to eduAdvise</h1>
          <p>Your global education journey starts here with eduAdvise, your dedicated partner in pursuing higher education abroad. Transform your dreams into reality with our comprehensive guidance.</p>
          <button className={heroStyles.ctaButton} onClick={() => window.location.href = '/auth'}>
            Get Started
          </button>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className={`${sectionStyles.section} fade-in ${visibleSections.has('services') ? 'visible' : ''}`}>
        <h2>Our Core Services</h2>
        <div className={sectionStyles.servicesGrid}>
          <ServiceCard
            icon="🎯"
            title="Course Selection"
            description="Expert advice on choosing the right courses and programs tailored to your aspirations and academic profile."
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
          <ServiceCard
            icon="🏛️"
            title="University Admissions"
            description="Assistance with applications, essays, and securing admissions to prestigious institutions globally."
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
          <ServiceCard
            icon="📋"
            title="Visa Guidance"
            description="Comprehensive support for student visa applications, ensuring a smooth transition to your study destination."
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className={`${sectionStyles.section} fade-in ${visibleSections.has('benefits') ? 'visible' : ''}`}>
        <h2>Why Choose Overseas Education?</h2>
        <div className={sectionStyles.benefitsGrid}>
          <BenefitCard
            icon="🌍"
            title="Global Perspective"
            description="Gain a broader worldview and cultural understanding by studying in a new country."
            color="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
          <BenefitCard
            icon="💼"
            title="Enhanced Career Prospects"
            description="International degrees often lead to better job opportunities and higher earning potential."
            color="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
          <BenefitCard
            icon="🌱"
            title="Personal Growth"
            description="Develop independence, problem-solving skills, and adaptability in a new environment."
            color="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
        </div>
      </section>

      {/* Training Section */}
      <section id="training" className={`${sectionStyles.section} fade-in ${visibleSections.has('training') ? 'visible' : ''}`}>
        <h2>Training for Success</h2>
        <div className={sectionStyles.trainingGrid}>
          <TrainingCard
            icon="🗣️"
            title="Language Proficiency"
            description="Preparation for IELTS, TOEFL, and other language tests to meet university requirements."
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
          <TrainingCard
            icon="📊"
            title="Aptitude Tests"
            description="Coaching for GRE, GMAT, SAT, and other standardized entrance examinations."
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
          <TrainingCard
            icon="🎤"
            title="Interview Preparation"
            description="Mock interviews and personalized feedback to boost confidence for university interviews."
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
        </div>
      </section>

      {/* Destinations Section */}
      <section id="destinations" className={`${sectionStyles.section} fade-in ${visibleSections.has('destinations') ? 'visible' : ''}`}>
        <h2>Popular Study Destinations</h2>
        <p style={{ textAlign: 'center', marginBottom: '3rem', fontSize: '1.2rem', opacity: 0.9 }}>
          Explore top countries favored by international students for their academic excellence and vibrant student life.
        </p>
        <div className={sectionStyles.destinationsGrid}>
          <DestinationCard icon="🇺🇸" title="United States" color="rgba(103,0,103,0.3)" />
          <DestinationCard icon="🇬🇧" title="United Kingdom" color="rgba(103,0,103,0.3)" />
          <DestinationCard icon="🇨🇦" title="Canada" color="rgba(103,0,103,0.3)" />
          <DestinationCard icon="🇦🇺" title="Australia" color="rgba(103,0,103,0.3)" />
          <DestinationCard icon="🇩🇪" title="Germany" color="rgba(103,0,103,0.3)" />
          <DestinationCard icon="🇮🇪" title="Ireland" color="rgba(103,0,103,0.3)" />
          <DestinationCard icon="🇳🇿" title="New Zealand" color="rgba(103,0,103,0.3)" />
          <DestinationCard icon="🇸🇬" title="Singapore" color="rgba(103,0,103,0.3)" />
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className={`${sectionStyles.section} fade-in ${visibleSections.has('contact') ? 'visible' : ''}`}>
        <h2>Connect with Us</h2>
        <div className={sectionStyles.contactInfo}>
          <ContactCard
            icon="📧"
            title="Email"
            description="info@eduadvise.com"
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
          <ContactCard
            icon="📱"
            title="Phone"
            description="+1 (123) 456-7890"
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
          <ContactCard
            icon="📍"
            title="Address"
            description="123 Global Pathways, EduCity, World"
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
          <ContactCard
            icon="📱"
            title="Follow Us"
            description="Stay connected with us on social media for the latest updates, tips, and success stories."
            gradient="linear-gradient(135deg, rgb(103,0,103), rgba(103,0,103,0.7))"
          />
        </div>
      </section>
    </>
  );
};

export default LandingPage;
