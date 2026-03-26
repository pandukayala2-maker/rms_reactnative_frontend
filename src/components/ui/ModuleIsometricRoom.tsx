import React from 'react';
import Svg, { Path, G, Rect, Defs, LinearGradient, Stop, Filter, FeGaussianBlur, Circle } from 'react-native-svg';

/**
 * High-quality 3D Isometric Room component rendered as SVG to match the user's mockup.
 * This replaces the need for external PNG assets while maintaining a professional 3D look.
 */
interface ModuleRoomProps {
  label: string;
  badge: string;
  type: 'admin' | 'hr' | 'reports' | 'menu' | 'inventory' | 'pos';
}

export const ModuleIsometricRoom: React.FC<ModuleRoomProps> = ({ label, type }) => {
  const floorColor = "#DDE2E8";
  const wallColorLeft = "#EAF0F4";
  const wallColorRight = "#F2F7FA";
  const accentColor = "#2FAF9E";

  const renderContent = () => {
    switch (type) {
      case 'admin':
        return (
          <G transform="translate(40, 45)">
            {/* Table */}
            <Path d="M 0 5 L 40 5 L 30 15 L -10 15 Z" fill="#FFF" />
            <Rect x="-10" y="15" width="5" height="15" fill="#BDC7D1" />
            <Rect x="35" y="5" width="5" height="15" fill="#BDC7D1" />
            {/* Laptop */}
            <Rect x="15" y="0" width="10" height="7" fill="#BDC7D1" />
          </G>
        );
      case 'hr':
        return (
          <G transform="translate(45, 40)">
            {/* Shelf */}
            <Rect x="30" y="10" width="20" height="30" fill="#BDC7D1" />
            <Path d="M 30 10 L 50 10 L 45 15 L 25 15 Z" fill="#EAF0F4" />
          </G>
        );
      case 'reports':
        return (
          <G transform="translate(35, 45)">
            {/* Large monitor */}
            <Rect x="10" y="0" width="15" height="10" fill="#2C3E50" />
            <Rect x="30" y="2" width="15" height="10" fill="#2C3E50" />
            <Path d="M 0 15 L 60 15 L 50 25 L -10 25 Z" fill="#FFF" />
          </G>
        );
      case 'menu':
        return (
          <G transform="translate(40, 45)">
            {/* Counter */}
            <Rect x="10" y="10" width="40" height="20" fill="#FFF" />
            <Path d="M 10 10 L 50 10 L 40 20 L 0 20 Z" fill="#BDC7D1" />
          </G>
        );
      case 'inventory':
        return (
          <G transform="translate(40, 35)">
            {/* Racks */}
            <Rect x="10" y="10" width="15" height="40" stroke="#BDC7D1" strokeWidth="2" fill="none" />
            <Rect x="15" y="15" width="10" height="5" fill="#F59E0B" />
          </G>
        );
      case 'pos':
        return (
          <G transform="translate(35, 45)">
            {/* Register */}
            <Rect x="20" y="10" width="20" height="15" fill="#2C3E50" />
            <Path d="M 0 25 L 50 25 L 40 35 L -10 35 Z" fill="#FFF" />
          </G>
        );
      default:
        return null;
    }
  };

  return (
    <View style={{ width: '100%', aspectRatio: 1.2 }}>
      <Svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%' }}>
        <Defs>
          <Filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <FeGaussianBlur in="SourceAlpha" stdDeviation="3" />
          </Filter>
        </Defs>

        {/* Global Shadow */}
        <Circle cx="60" cy="95" r="45" fill="rgba(0,0,0,0.05)" transform="scale(1, 0.3)" />

        {/* Floor Section */}
        <G transform="translate(60, 90)">
          <Path 
            d="M 0 -15 L 50 -40 L 0 -65 L -50 -40 Z" 
            fill={floorColor} 
            stroke="#D1D9E0" 
            strokeWidth="0.5"
          />
        </G>

        {/* Walls Section */}
        <G transform="translate(60, 90)">
          {/* Left Wall */}
          <Path 
            d="M -50 -40 L 0 -65 L 0 -115 L -50 -90 Z" 
            fill={wallColorLeft} 
            stroke="#D1D9E0" 
            strokeWidth="0.5"
          />
          {/* Right Wall */}
          <Path 
            d="M 0 -65 L 50 -40 L 50 -90 L 0 -115 Z" 
            fill={wallColorRight} 
            stroke="#D1D9E0" 
            strokeWidth="0.5"
          />
        </G>

        {/* Badge Attached to Wall */}
        <G transform="translate(60, 45)">
          <Rect 
            x="5" y="-10" width="40" height="12" 
            rx="2" fill={accentColor} 
            transform="skewY(-26)" 
          />
          {/* Manual Text Simulation in SVG for consistency */}
          <Path d="M 12 -4 L 14 -8 L 16 -4 M 13 -6 L 15 -6" stroke="white" strokeWidth="1" fill="none" /> 
        </G>

        {/* Dynamic Content */}
        <G transform="translate(60, 90) skewY(-26)">
          {renderContent()}
        </G>
      </Svg>
    </View>
  );
};

import { View } from "react-native";
