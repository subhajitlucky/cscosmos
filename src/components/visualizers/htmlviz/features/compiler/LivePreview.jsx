'use client';
import React from 'react';

export default function LivePreview({ code, title = 'Browser preview' }) {
    return (
        <div className="h-full w-full rounded-xl overflow-hidden border border-slate-700 bg-white text-slate-900">
            <div className="h-9 bg-slate-100 border-b border-slate-200 flex items-center px-4 justify-between">
                <div className="flex items-center gap-2">
                    <div className="flex gap-1" aria-hidden="true">
                        <div className="w-2 h-2 rounded-full bg-slate-400" />
                        <div className="w-2 h-2 rounded-full bg-slate-400" />
                    </div>
                    <span className="text-xs text-slate-700 font-semibold">{title}</span>
                </div>
                <div className="text-[10px] text-slate-700 bg-slate-200 px-2 py-0.5 rounded-full font-mono">
                    localhost preview
                </div>
            </div>
            <iframe
                title="Live preview of your HTML"
                srcDoc={code}
                className="w-full h-[calc(100%-36px)] bg-white"
                sandbox="allow-scripts"
            />
        </div>
    );
}
