// "Scan while I shop": each scan checks the item off the grocery list and puts it
// in the pantry. It's the pantry scanner in its shopping mode.
import React from 'react';
import { ScannerOverlay } from './Pantry.jsx';

export const ShopScanner = ({ onClose }) => <ScannerOverlay purpose="shop" onClose={onClose} />;
