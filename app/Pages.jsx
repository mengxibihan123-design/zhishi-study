import React from 'react'
import {createRoot} from 'react-dom/client'
import Desk from './Desk'
import {ArtSource} from './Campus'
import './globals.css'

createRoot(document.getElementById('desk')).render(
 <ArtSource.Provider value={name=>'./'+name}><Desk uid=""/></ArtSource.Provider>
)
