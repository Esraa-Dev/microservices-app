
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

const Breadcrumbs = ({ title }) => {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Link
        href="/dashboard"
        className="text-gray-500 hover:text-primary transition-colors"
      >
        Dashboard
      </Link>

      <ChevronRight size={16} className="text-gray-400" />

      <span className="font-medium text-gray-900">
        {title}
      </span>
    </div>
  );
};

export default Breadcrumbs;
