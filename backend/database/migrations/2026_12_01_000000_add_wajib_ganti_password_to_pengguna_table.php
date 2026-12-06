<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pengguna', function (Blueprint $table) {
            if (!Schema::hasColumn('pengguna', 'wajib_ganti_password')) {
                $table->boolean('wajib_ganti_password')->default(false)->after('status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('pengguna', function (Blueprint $table) {
            if (Schema::hasColumn('pengguna', 'wajib_ganti_password')) {
                $table->dropColumn('wajib_ganti_password');
            }
        });
    }
};
