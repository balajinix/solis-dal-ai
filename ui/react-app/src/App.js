import React from "react";
import {
  Content,
  Header,
  HeaderName,
  Theme,
} from "@carbon/react";

import "./app.scss";
import HomePage from "./pages/HomePage/HomePage";
import Navigation from "./components/navigation/Navigation";
import { Provider } from "react-redux";
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from "./store";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import Concert from "./pages/SolisProducts/Concert";
import ChatAI from "./pages/SolisProducts/ChatAI";
import SolisDALAI from "./pages/SolisProducts/SolisDALAI";
import Turbo from "./pages/SolisProducts/Turbo";
import Instana from "./pages/SolisProducts/Instana";

function App() {

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <BrowserRouter>
          <Content>
            <Theme theme="g100">
              <Header aria-label="Solis">
                <HeaderName href="" prefix="IBM">
                   Solis - Product Federation Demo
                </HeaderName>
              </Header>
            </Theme>
            <Navigation />
            <Theme theme="g10">
              <Routes>
                <Route exact path="/" element={<Navigate to="/homepage" />} />
                <Route path="/homepage" element={<HomePage />} />
                <Route path="/turbo" element={<Turbo />} />
                <Route path="/instana" element={<Instana />} />
                <Route path="/concert" element={<Concert />} />
                <Route path="/chatai" element={<ChatAI />} />
                <Route path="/solis-dal-ai" element={<SolisDALAI />} />
              </Routes>
            </Theme>
          </Content>
        </BrowserRouter>
      </PersistGate>
    </Provider>
  );
}

export default App;
