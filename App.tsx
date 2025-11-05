import React from 'react';

import { ToastProvider, DataProvider, AuthProvider, ModalProvider, useAuth } from './src/contexts';
import { AppWrapper } from './src/components';
import { AuthScreen } from './src/AuthScreen';
import { MainApp } from './src/layout';
import { AllModals } from './src/modals';

// --- MAIN APP COMPONENT ---

function App() {
  return (
    <ToastProvider>
        <DataProvider>
            <AuthProvider>
                <AppContent />
            </AuthProvider>
        </DataProvider>
    </ToastProvider>
  );
}

const AppContent = () => {
    const { isLocked } = useAuth();
    
    return (
      <AppWrapper>
        <ModalProvider>
          {isLocked ? <AuthScreen /> : <MainApp />}
          <AllModals />
        </ModalProvider>
      </AppWrapper>
    );
}

export default App;
