(() => {
    'use strict';

    function initializeMedicalSidebar() {
        if (document.getElementById('medical_sidebar')) return;

        const mainEl = document.querySelector('main');
        if (!mainEl) {
            console.warn('Medical sidebar: main element not found.');
            return;
        }

        // إعدادات التنسيق وحفظ البيانات...
    }
})();
        const style = document.createElement('style');
        style.textContent = `
            .sidebar { position: fixed; right: -380px; width: 340px; height: 100dvh; background: var(--card); z-index: 1000; padding: 24px; transition: right 0.3s ease; overflow-y: auto; }
            .sidebar.open { right: 0; }
            .sidebar-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: none; z-index: 900; }
            .sidebar-overlay.active { display: block; }
        `;
        document.head.appendChild(style);

        // إضافة عناصر القائمة...
        // الدوال الخاصة بالحسابات والتغذية العلاجية...
        //

        window.printPlan = () => {
             // منطق الطباعة المباشرة أو التصدير
            window.print();
        };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeMedicalSidebar);
    } else {
        initializeMedicalSidebar();
    }
})();
